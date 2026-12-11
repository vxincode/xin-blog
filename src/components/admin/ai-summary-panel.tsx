"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { formatDateTime } from "@/lib/utils";

function modelLabel(model: string): string {
  if (!model) return "尚未生成";
  if (model === "local") return "本地规则生成（未配置 AI 模型）";
  return model;
}

export function AiSummaryPanel({
  postId,
  summary,
  model,
  generatedAt,
  enabled,
}: {
  postId: number;
  summary: string;
  model: string;
  generatedAt: string | null;
  /** 后台「设置 → AI 摘要」里的总开关 */
  enabled: boolean;
}) {
  const [current, setCurrent] = useState(summary);
  const [currentModel, setCurrentModel] = useState(model);
  const [currentAt, setCurrentAt] = useState(generatedAt);
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    if (loading) return;
    setLoading(true);
    try {
      const result = await adminApi.post<{
        aiSummary: string;
        aiSummaryModel: string;
        aiSummaryAt: string | null;
      }>(`/api/v1/admin/posts/${postId}/summary`);
      setCurrent(result.aiSummary);
      setCurrentModel(result.aiSummaryModel);
      setCurrentAt(result.aiSummaryAt);
      toast.success("摘要已生成");
    } catch (err) {
      toast.error(errorMessage(err, "生成摘要失败"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium">AI 摘要</h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleGenerate()}
          disabled={loading || !enabled}
        >
          {loading ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles aria-hidden="true" />
          )}
          {loading ? "生成中…" : current ? "重新生成" : "生成"}
        </Button>
      </div>

      <p className="mt-3 text-sm leading-relaxed">
        {current ? current : <span className="text-muted-foreground">还没有生成摘要。</span>}
      </p>

      {enabled ? null : (
        <p className="mt-3 rounded-md border bg-muted/40 p-3 font-mono text-xs text-muted-foreground">
          AI 摘要已关闭：文章页不会显示摘要，也不能生成。可以在「设置 → AI 摘要」里开启。
        </p>
      )}

      <dl className="mt-4 flex flex-col gap-1 border-t border-line pt-3 font-mono text-xs text-muted-foreground">
        <div className="flex gap-2">
          <dt>来源模型：</dt>
          <dd>{modelLabel(currentModel)}</dd>
        </div>
        <div className="flex gap-2">
          <dt>生成时间：</dt>
          <dd>{currentAt ? formatDateTime(currentAt) : "—"}</dd>
        </div>
      </dl>

      {loading ? (
        <p className="mt-3 font-mono text-xs text-muted-foreground">
          正在生成，可能需要十几秒，请稍候…
        </p>
      ) : null}
    </section>
  );
}
