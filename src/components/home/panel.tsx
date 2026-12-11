import type * as React from "react";
import { cn } from "@/lib/utils";
import { CopyLinkButton } from "./copy-link-button";

/** 斜纹分隔条：横跨整个视口，两侧保留栏目的竖线 */
export function StripeDivider() {
  return <div className="stripe-divider h-8 w-full border-x" />;
}

interface PanelProps {
  id: string;
  /** 区块标题；不传则用 srTitle（只给读屏软件） */
  title?: string;
  srTitle?: string;
  count?: number;
  className?: string;
  children: React.ReactNode;
}

/** 首页区块：标题（带锚点与复制链接按钮）+ 内容 */
export function Panel({ id, title, srTitle, count, className, children }: PanelProps) {
  return (
    <section
      id={id}
      data-slot="panel"
      className={cn(
        "screen-line-top screen-line-bottom border-x screen-line-bottom-border",
        className,
      )}
    >
      {title ? (
        <header data-slot="panel-header" className="screen-line-bottom px-4">
          <h2
            data-slot="panel-title"
            className="group/panel-title flex items-center py-4 font-heading text-3xl font-medium tracking-tight text-balance"
          >
            <a href={`#${id}`}>{title}</a>
            {count !== undefined ? (
              <sup className="relative top-[-0.75em] ml-1 text-sm font-medium tracking-normal text-muted-foreground">
                ({count})
              </sup>
            ) : null}
            <CopyLinkButton id={id} />
          </h2>
        </header>
      ) : (
        <h2 className="sr-only">{srTitle}</h2>
      )}
      {children}
    </section>
  );
}

/** 小图标块：信息栏、教育经历、项目列表里共用 */
export function IconTile({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      data-slot="icon-tile"
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md border border-muted-foreground/15 bg-muted text-muted-foreground ring-1 ring-border/50 ring-offset-1 ring-offset-background select-none dark:ring-line [&_svg]:size-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** 手写标注用的弯曲箭头 */
export function NoteArrow({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M34 4c1 15-5 26-21 30" />
      <path d="m22 37-9-3 7.5-8" />
    </svg>
  );
}
