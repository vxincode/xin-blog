import { extractProse, stripMarkdown } from "@/server/lib/markdown";
import type { AiSettings } from "@/server/services/ai";
import { writeLog } from "@/server/services/logs";

export interface SummaryResult {
  summary: string;
  /** 生成摘要的模型；本地兜底为 local */
  model: string;
}

const SYSTEM_PROMPT = [
  "你是一个博客文章摘要助手。",
  "请用简体中文为用户给出的文章生成一段摘要，要求：",
  "1. 直接输出摘要正文，不要标题、序号、引号或任何前缀；",
  "2. 控制在 100 到 160 字之间；",
  "3. 概括文章讨论的核心问题、关键结论和价值；",
  "4. 客观准确，不添加原文没有的信息。",
].join("\n");

/**
 * 输出额度。推理模型（例如 deepseek-flash）会先「思考」再写正文，
 * 思考过程也占用这个额度；额度太小的话正文会被截断成空。
 */
const MAX_TOKENS = 1600;
const REQUEST_TIMEOUT_MS = 45_000;

export function isAiConfigured(settings: AiSettings): boolean {
  return settings.apiKey.trim().length > 0;
}

/** 没有配置模型时的兜底：截取正文开头 */
export function localSummary(markdown: string): string {
  const plain = stripMarkdown(extractProse(markdown)) || stripMarkdown(markdown);
  if (plain.length <= 160) return plain;
  const cut = plain.slice(0, 160);
  const lastStop = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("."), cut.lastIndexOf("！"));
  return `${(lastStop > 80 ? cut.slice(0, lastStop + 1) : cut).trim()}…`;
}

function truncate(markdown: string, maxLength: number): string {
  if (markdown.length <= maxLength) return markdown;
  return `${markdown.slice(0, maxLength)}\n\n（正文过长，已截断）`;
}

interface Completion {
  text: string;
  model: string;
  /** length 表示被额度截断 */
  finishReason: string | null;
}

async function requestSummary(
  baseUrl: string,
  settings: AiSettings,
  input: { title: string; content: string },
  maxTokens: number,
): Promise<Completion> {
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      temperature: 0.3,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `标题：${input.title}\n\n正文：\n${truncate(input.content, 8000)}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = (await response.json()) as {
    model?: string;
    choices?: Array<{ finish_reason?: string; message?: { content?: string } }>;
  };
  const choice = data.choices?.[0];
  return {
    text: choice?.message?.content?.trim() ?? "",
    model: data.model ?? settings.model,
    finishReason: choice?.finish_reason ?? null,
  };
}

/**
 * 调用 OpenAI 兼容的 /chat/completions 接口生成摘要。
 * 支持 OpenAI、DeepSeek、通义千问、智谱、MiniMax 等；失败时回退到本地摘要。
 */
export async function generateSummary(
  input: { title: string; content: string },
  settings: AiSettings,
): Promise<SummaryResult> {
  if (!isAiConfigured(settings)) {
    return { summary: localSummary(input.content), model: "local" };
  }

  const baseUrl = settings.baseUrl.replace(/\/+$/, "");
  try {
    let completion = await requestSummary(baseUrl, settings, input, MAX_TOKENS);
    // 思考过程把额度占满、正文被截断：加大额度再试一次
    if (!completion.text && completion.finishReason === "length") {
      completion = await requestSummary(baseUrl, settings, input, MAX_TOKENS * 2);
    }
    if (!completion.text) {
      throw new Error(completion.finishReason === "length" ? "输出被长度限制截断" : "返回内容为空");
    }
    return { summary: completion.text, model: completion.model };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn("[ai] 生成摘要失败，已回退到本地摘要：", reason);
    // 留一条运维日志，后台与安卓端都能看到回退原因
    void writeLog("warn", "ops", "AI 摘要生成失败，已回退到本地摘要", {
      model: settings.model,
      reason,
    });
    return { summary: localSummary(input.content), model: "local" };
  }
}

/** 测试接口是否可用：发一句很短的话，看模型能否返回 */
export async function testAiConnection(
  settings: AiSettings,
): Promise<{ ok: boolean; message: string }> {
  if (!settings.baseUrl.trim() || !settings.apiKey.trim() || !settings.model.trim()) {
    return { ok: false, message: "请先填写接口地址、API Key 和模型" };
  }

  const baseUrl = settings.baseUrl.replace(/\/+$/, "");
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model,
        max_tokens: 32,
        messages: [{ role: "user", content: "请只回复 OK" }],
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      return {
        ok: false,
        message: `接口返回 HTTP ${response.status}${detail ? `：${detail.slice(0, 160)}` : ""}`,
      };
    }

    const data = (await response.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) return { ok: false, message: "接口返回了空内容" };
    return {
      ok: true,
      message: `连接成功（模型 ${data.model ?? settings.model}）：${reply.slice(0, 60)}`,
    };
  } catch (error) {
    return {
      ok: false,
      message: `连接失败：${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
