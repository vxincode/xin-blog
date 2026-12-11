"use client";

import { Link2 } from "lucide-react";
import { toast } from "sonner";

/** 复制当前页面某个区块的锚点链接 */
export function CopyLinkButton({ id }: { id: string }) {
  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("已复制链接");
    } catch {
      toast.error("复制失败，请手动复制");
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy link to section"
      title="Copy link to section"
      className="ml-2 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground opacity-0 outline-none transition-[color,opacity] group-hover/panel-title:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Link2 className="size-4" />
    </button>
  );
}
