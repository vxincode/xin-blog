export function EmptyState({ text = "暂无数据" }: { text?: string }) {
  return (
    <div className="flex items-center justify-center px-4 py-12 text-center">
      <p className="font-mono text-xs text-muted-foreground">{text}</p>
    </div>
  );
}
