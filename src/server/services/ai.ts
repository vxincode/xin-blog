import { env } from "@/server/env";
import { getSetting, setSetting } from "@/server/services/settings";

export interface AiSettings {
  /** 总开关：关闭后文章页与接口都不显示摘要，也不会生成 */
  enabled: boolean;
  /** 发布或更新文章时自动生成摘要（需要总开关开启） */
  autoSummary: boolean;
  /** OpenAI 兼容接口地址，例如 https://api.openai.com/v1 */
  baseUrl: string;
  /** 留空时退回本地规则摘要 */
  apiKey: string;
  model: string;
}

const AI_KEY = "ai";

/** 环境变量作为初始值；后台「设置 → AI 摘要」保存后以数据库为准 */
export const defaultAiSettings: AiSettings = {
  enabled: true,
  autoSummary: env.AI_AUTO_SUMMARY,
  baseUrl: env.AI_BASE_URL,
  apiKey: env.AI_API_KEY,
  model: env.AI_MODEL,
};

export async function getAiSettings(): Promise<AiSettings> {
  return getSetting<AiSettings>(AI_KEY, defaultAiSettings);
}

export async function updateAiSettings(patch: Partial<AiSettings>): Promise<AiSettings> {
  const current = await getAiSettings();
  return setSetting<AiSettings>(AI_KEY, { ...current, ...patch });
}
