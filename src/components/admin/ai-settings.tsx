"use client";

import { Eye, EyeOff, Loader2, Plug } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { StatusButton, type ButtonStatus } from "@/components/status-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface AiForm {
  enabled: boolean;
  autoSummary: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
  /** 是否已经保存过 API Key（接口不回传密钥本身） */
  hasApiKey: boolean;
}

const EMPTY_FORM: AiForm = {
  enabled: true,
  autoSummary: true,
  baseUrl: "",
  apiKey: "",
  model: "",
  hasApiKey: false,
};

/** 「设置 → AI 摘要」标签页：总开关、自动生成与模型配置 */
export function AiSettings() {
  const [form, setForm] = useState<AiForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<ButtonStatus>("idle");
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .get<AiForm>("/api/v1/admin/ai/settings")
      .then((data) => {
        if (active) setForm({ ...EMPTY_FORM, ...data });
      })
      .catch((err) => {
        if (active) toast.error(errorMessage(err, "读取 AI 摘要设置失败"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function update<K extends keyof AiForm>(key: K, value: AiForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setTestResult(null);
  }

  async function handleTest() {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    try {
      const result = await adminApi.post<{ ok: boolean; message: string }>("/api/v1/admin/ai/test", {
        settings: {
          enabled: form.enabled,
          autoSummary: form.autoSummary,
          baseUrl: form.baseUrl,
          apiKey: form.apiKey,
          model: form.model,
        },
      });
      setTestResult(result);
    } catch (err) {
      setTestResult({ ok: false, message: errorMessage(err, "测试连接失败") });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave() {
    setSaveStatus("loading");
    try {
      const saved = await adminApi.put<AiForm>("/api/v1/admin/ai/settings", {
        enabled: form.enabled,
        autoSummary: form.autoSummary,
        baseUrl: form.baseUrl,
        apiKey: form.apiKey,
        model: form.model,
      });
      setForm({ ...EMPTY_FORM, ...saved });
      toast.success("AI 摘要设置已保存");
      setSaveStatus("success");
      window.setTimeout(() => setSaveStatus("idle"), 1500);
    } catch (err) {
      toast.error(errorMessage(err, "保存失败"));
      setSaveStatus("idle");
    }
  }

  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="text-sm font-medium">AI 摘要</h2>
      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
        文章页的 AI 摘要块：关闭后不显示，也不会生成。
      </p>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span className="font-mono text-xs">加载中…</span>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4 rounded-md border p-3">
            <div className="min-w-0">
              <Label htmlFor="ai-enabled">启用 AI 摘要</Label>
              <p className="font-mono text-xs text-muted-foreground">
                关闭后文章页与接口都不显示摘要，后台也不能生成。
              </p>
            </div>
            <Switch
              id="ai-enabled"
              checked={form.enabled}
              onCheckedChange={(checked) => update("enabled", checked)}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-md border p-3">
            <div className="min-w-0">
              <Label htmlFor="ai-auto">发布时自动生成</Label>
              <p className="font-mono text-xs text-muted-foreground">
                发布或更新文章后自动生成摘要（需要总开关开启）。
              </p>
            </div>
            <Switch
              id="ai-auto"
              checked={form.autoSummary}
              onCheckedChange={(checked) => update("autoSummary", checked)}
              disabled={!form.enabled}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-base-url">接口地址</Label>
              <Input
                id="ai-base-url"
                value={form.baseUrl}
                onChange={(event) => update("baseUrl", event.target.value)}
                placeholder="https://api.openai.com/v1"
                className="font-mono text-sm"
                autoComplete="off"
              />
              <p className="font-mono text-xs text-muted-foreground">
                OpenAI 兼容接口：DeepSeek、通义、智谱、MiniMax 等都可以。
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ai-model">模型</Label>
              <Input
                id="ai-model"
                value={form.model}
                onChange={(event) => update("model", event.target.value)}
                placeholder="gpt-4o-mini"
                className="font-mono text-sm"
                autoComplete="off"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ai-api-key">API Key</Label>
            <div className="flex gap-2">
              <Input
                id="ai-api-key"
                type={showKey ? "text" : "password"}
                value={form.apiKey}
                onChange={(event) => update("apiKey", event.target.value)}
                placeholder={form.hasApiKey ? "已保存，留空则不修改" : "留空则使用本地规则摘要"}
                className="font-mono text-sm"
                autoComplete="off"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={showKey ? "隐藏 API Key" : "显示 API Key"}
                onClick={() => setShowKey((current) => !current)}
              >
                {showKey ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              没有 API Key 时，摘要退回本地规则（截取正文开头）。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => void handleTest()} disabled={testing}>
              {testing ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Plug aria-hidden="true" />
              )}
              测试连接
            </Button>
            <StatusButton status={saveStatus} successLabel="已保存" onClick={handleSave}>
              保存设置
            </StatusButton>
          </div>

          {testResult ? (
            <p
              className={cn(
                "rounded-md border p-3 font-mono text-xs",
                testResult.ok
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-destructive/40 bg-destructive/10 text-destructive",
              )}
            >
              {testResult.message}
            </p>
          ) : null}

          <div className="rounded-md border bg-muted/40 p-3 font-mono text-xs text-muted-foreground">
            <p>
              当前状态：{form.enabled ? "已启用" : "已关闭"}；摘要来源：
              {form.apiKey || form.hasApiKey ? `模型 ${form.model || "未填写"}` : "本地规则"}
            </p>
            <p className="mt-1">
              环境变量 AI_BASE_URL / AI_API_KEY / AI_MODEL 只作为初始值，保存后以后台这里为准。
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
