"use client";

import { MapPin } from "lucide-react";
import * as React from "react";
import { Avatar } from "@/components/site/avatar";
import { MomentImages } from "@/components/site/moment-images";
import { RichText } from "@/components/site/rich-text";
import { VerifiedBadge } from "@/components/site/verified-badge";
import { Twemoji } from "@/components/twemoji";
import { cn, formatDateTime, formatRelative } from "@/lib/utils";
import type { Moment } from "@/server/db/schema";

/** 单条说说：一行一条，上下用贯穿全宽的细线分割（分隔线由页面加在每一行外面） */
export function MomentCard({
  moment,
  author,
  avatar,
}: {
  moment: Moment;
  author: string;
  avatar?: string;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const [overflows, setOverflows] = React.useState(false);
  const contentRef = React.useRef<HTMLParagraphElement>(null);

  React.useEffect(() => {
    const element = contentRef.current;
    if (element) setOverflows(element.scrollHeight > element.clientHeight + 1);
  }, [moment.content]);

  const iso = moment.createdAt.toISOString();

  return (
    <article id={`moment-${moment.id}`} className="px-4 py-6">
      <header className="flex items-center gap-2.5">
        <Avatar src={avatar} name={author} className="size-8 text-xs" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">{author}</span>
            <VerifiedBadge className="size-4" />
            {moment.pinned ? (
              <span className="shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">
                置顶
              </span>
            ) : null}
            {moment.mood ? <Twemoji className="text-sm">{moment.mood}</Twemoji> : null}
          </div>
          <time
            dateTime={iso}
            title={formatDateTime(moment.createdAt)}
            className="block font-mono text-xs text-muted-foreground"
          >
            {formatRelative(moment.createdAt)}
          </time>
        </div>
      </header>

      <p
        ref={contentRef}
        className={cn(
          "mt-3 text-sm/relaxed whitespace-pre-wrap break-words",
          !expanded && "line-clamp-8",
        )}
      >
        <RichText text={moment.content} />
      </p>
      {overflows || expanded ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-1 font-mono text-xs text-muted-foreground outline-none transition-colors hover:text-foreground"
        >
          {expanded ? "收起" : "展开"}
        </button>
      ) : null}

      <MomentImages images={moment.images} />

      {moment.location ? (
        <footer className="mt-3 flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <MapPin className="size-3" />
            {moment.location}
          </span>
        </footer>
      ) : null}
    </article>
  );
}
