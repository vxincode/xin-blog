"use client";

import { useTheme } from "next-themes";
import * as React from "react";
import { switchThemeWithTransition } from "@/lib/theme-transition";
import { cn } from "@/lib/utils";

/** 黑白各半的圆形图标，深色模式下旋转 180°；切换时从按钮位置圆形揭示新主题 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";

  function handleToggle(event: React.MouseEvent<HTMLButtonElement>) {
    const next = isDark ? "light" : "dark";
    const rect = event.currentTarget.getBoundingClientRect();

    switchThemeWithTransition(
      () => {
        // 立刻改 <html> 的类名，View Transition 才能拍到新主题的快照。
        // next-themes 随后会按同一主题再应用一次，结果一致。
        const root = document.documentElement;
        root.classList.remove(next === "dark" ? "light" : "dark");
        root.classList.add(next);
        root.style.colorScheme = next;
        setTheme(next);
      },
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "切换到浅色模式" : "切换到深色模式"}
      title={isDark ? "切换到浅色模式" : "切换到深色模式"}
      className={cn(
        "relative flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors select-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" className="size-5">
        <path
          d="M16 .5C7.4.5.5 7.4.5 16S7.4 31.5 16 31.5 31.5 24.6 31.5 16 24.6.5 16 .5zm0 28.1V3.4C23 3.4 28.6 9 28.6 16S23 28.6 16 28.6z"
          className="origin-center transition-transform duration-500 dark:rotate-180"
        />
      </svg>
    </button>
  );
}
