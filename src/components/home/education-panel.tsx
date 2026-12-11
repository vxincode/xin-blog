"use client";

import { GraduationCap, Plus } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import type { EducationItem } from "@/server/db/schema";
import { IconTile, Panel } from "./panel";

function EducationEntry({
  item,
  last,
  defaultOpen = false,
}: {
  item: EducationItem;
  last: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <div className="relative before:absolute before:left-3 before:h-full before:w-px before:bg-border">
      {/* 时间线末端的拐角 */}
      {last ? (
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-3 flex size-4 bg-background">
          <span className="size-full -translate-y-2.25 rounded-bl-sm border-b border-l" />
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="group relative block w-full text-left outline-none before:absolute before:-top-1 before:-right-1 before:-bottom-1.5 before:left-7 before:-z-1 before:rounded-lg before:transition-colors hover:before:bg-accent-muted focus-visible:before:ring-3 focus-visible:before:ring-ring/50"
      >
        <div className="relative z-1 mb-1 flex items-start gap-3 text-base">
          <IconTile>
            <GraduationCap />
          </IconTile>
          <h3 className="flex-1 font-medium text-balance">{item.school}</h3>
          <div className="shrink-0 text-muted-foreground">
            <Plus className={cn("size-4 transition-transform", open && "rotate-45")} />
          </div>
        </div>

        <dl className="flex flex-wrap items-center gap-x-2 pl-9 text-sm text-muted-foreground">
          <div>
            <dt className="sr-only">Study period</dt>
            <dd className="flex items-center gap-0.5 tabular-nums">
              <span>{item.from}</span>
              <span className="font-mono">—</span>
              <span>{item.to}</span>
            </dd>
          </div>
          {item.degree ? (
            <>
              <div className="h-4 w-px shrink-0 bg-border" />
              <div>
                <dt className="sr-only">Degree</dt>
                <dd>{item.degree}</dd>
              </div>
            </>
          ) : null}
          {item.field ? (
            <>
              <div className="h-4 w-px shrink-0 bg-border" />
              <div>
                <dt className="sr-only">Field of study</dt>
                <dd>{item.field}</dd>
              </div>
            </>
          ) : null}
        </dl>
      </button>

      {open && item.bullets.length > 0 ? (
        <div className="typeset typeset-description pt-3 pb-1 pl-9">
          <ul>
            {item.bullets.map((bullet, index) => (
              <li key={index}>{bullet}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** Education：时间线式的教育经历，点击展开要点 */
export function EducationPanel({ education }: { education: EducationItem[] }) {
  if (education.length === 0) return null;

  return (
    <Panel id="education" title="Education">
      {education.map((item, index) => (
        <div key={`${item.school}-${index}`} className="screen-line-bottom scroll-mt-14 p-4 last:screen-line-bottom-none">
          <EducationEntry
            item={item}
            last={index === education.length - 1}
            defaultOpen={index === 0}
          />
        </div>
      ))}
    </Panel>
  );
}
