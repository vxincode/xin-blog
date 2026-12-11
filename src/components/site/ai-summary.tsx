import { Sparkles } from "lucide-react";
import { formatDate } from "@/lib/utils";

export function AiSummary({
  summary,
  model,
  generatedAt,
}: {
  summary: string;
  model: string;
  generatedAt: Date | null;
}) {
  const source = model === "local" ? "本地规则生成（未配置 AI 模型）" : model;

  return (
    <section aria-label="AI 摘要" className="screen-line-bottom bg-accent-muted/50 px-4 py-4">
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted-foreground">
        <Sparkles className="size-3.5" />
        <span>AI 摘要</span>
        <span className="ml-auto">
          {source}
          {generatedAt ? ` · ${formatDate(generatedAt)}` : ""}
        </span>
      </div>
      <p className="text-sm/relaxed text-pretty">{summary}</p>
    </section>
  );
}
