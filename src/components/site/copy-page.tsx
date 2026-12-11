"use client";

import { useTiks } from "@rexa-developer/tiks/react";
import { Bot, ChevronDown, Search, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { siClaude, siCursor, siMarkdown } from "simple-icons";
import { useWebHaptics } from "web-haptics/react";
import { CopyStateIcon } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CopyState } from "@/hooks/use-copy-to-clipboard";

/** 同一篇文章的 Markdown 只取一次 */
const markdownCache = new Map<string, string>();

/** simple-icons 的品牌图标 */
function BrandIcon({ icon }: { icon: { path: string } }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d={icon.path} />
    </svg>
  );
}

/**
 * 「Copy page」：一键复制当前页面的 Markdown，并提供「View Options」下拉
 * （查看 Markdown、把页面交给各类 AI 工具阅读）。
 */
export function CopyPage({ markdownUrl }: { markdownUrl: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState("");
  const busyRef = useRef(false);

  const { success: tiksSuccess, error: tiksError } = useTiks();
  const { trigger: haptic } = useWebHaptics();

  // 绝对地址要在浏览器里才能拿到；首帧先用相对地址，避免水合不一致
  useEffect(() => setOrigin(window.location.origin), []);

  const absoluteUrl = origin ? `${origin}${markdownUrl}` : markdownUrl;
  const prompt = `Read ${absoluteUrl}, I want to ask questions about it.`;
  const query = (params: Record<string, string>) => new URLSearchParams(params).toString();

  const items = [
    { title: "View as Markdown", href: absoluteUrl, icon: <BrandIcon icon={siMarkdown} /> },
    {
      title: "Open in ChatGPT",
      href: `https://chatgpt.com/?${query({ hints: "search", q: prompt })}`,
      icon: <Bot aria-hidden="true" />,
    },
    {
      title: "Open in Claude",
      href: `https://claude.ai/new?${query({ q: prompt })}`,
      icon: <BrandIcon icon={siClaude} />,
    },
    {
      title: "Open in Cursor",
      href: `https://cursor.com/link/prompt?${query({ text: prompt })}`,
      icon: <BrandIcon icon={siCursor} />,
    },
    {
      title: "Open in Grok",
      href: `https://grok.com/?${query({ q: prompt })}`,
      icon: <Sparkles aria-hidden="true" />,
    },
    {
      title: "Open in Scira AI",
      href: `https://scira.ai/?${query({ q: prompt })}`,
      icon: <Search aria-hidden="true" />,
    },
  ];

  async function copy() {
    if (busyRef.current) return;
    busyRef.current = true;
    // 很快的请求不闪 loading
    const timer = setTimeout(() => setBusy(true), 150);

    try {
      const cached = markdownCache.get(markdownUrl);
      if (cached) {
        await navigator.clipboard.writeText(cached);
      } else if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        // 异步剪贴板：边取边写，网络请求不会让用户手势失效
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": fetch(markdownUrl)
              .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.text();
              })
              .then((text) => {
                markdownCache.set(markdownUrl, text);
                return text;
              }),
          }),
        ]);
      } else {
        const response = await fetch(markdownUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const text = await response.text();
        markdownCache.set(markdownUrl, text);
        await navigator.clipboard.writeText(text);
      }

      haptic("success");
      tiksSuccess();
      setState("done");
    } catch {
      haptic("error");
      tiksError();
      setState("error");
    } finally {
      clearTimeout(timer);
      setBusy(false);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      busyRef.current = false;
      setState("idle");
    }
  }

  return (
    <div role="group" className="flex items-stretch">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="h-7 gap-1.5 rounded-r-none border-none px-2 text-[0.8125rem] active:scale-100"
        aria-label="Copy page"
        aria-busy={busy}
        disabled={busy}
        onClick={copy}
      >
        <CopyStateIcon state={state} />
        <span className="max-[28rem]:hidden">Copy page</span>
      </Button>

      <span aria-hidden="true" className="my-1 w-px self-stretch bg-border" />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="size-7 rounded-l-none border-none px-0 active:scale-100"
            aria-label="View Options"
          >
            <ChevronDown className="mt-0.5 size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" alignOffset={-6} collisionPadding={16} className="w-fit">
          {items.map((item) => (
            <DropdownMenuItem key={item.title} asChild>
              <a href={item.href} target="_blank" rel="noopener noreferrer">
                {item.icon}
                {item.title}
              </a>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
