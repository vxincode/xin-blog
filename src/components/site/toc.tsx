"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { TocItem } from "@/server/db/schema";

export function Toc({ items, className }: { items: TocItem[]; className?: string }) {
  const [activeId, setActiveId] = React.useState<string | null>(items[0]?.id ?? null);

  React.useEffect(() => {
    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0 },
    );

    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;
  const minLevel = Math.min(...items.map((item) => item.level));

  return (
    <nav aria-label="目录" className={className}>
      <p className="mb-2 font-mono text-[0.6875rem] tracking-wider text-muted-foreground uppercase">
        目录
      </p>
      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item.id} style={{ paddingLeft: `${(item.level - minLevel) * 10}px` }}>
            <a
              href={`#${item.id}`}
              className={cn(
                "block truncate font-mono text-xs transition-colors",
                item.id === activeId ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
