import { lookupTech } from "@/config/tech";
import type { StackGroup } from "@/server/db/schema";
import { Panel } from "./panel";

const PILL_CLASS =
  "flex h-6 items-center justify-center gap-1.25 rounded-full bg-zinc-50/80 px-2 font-mono text-xs text-foreground inset-ring-1 inset-ring-foreground/10 transition-colors hover:bg-zinc-100 dark:bg-zinc-900/80 dark:hover:bg-zinc-800";

/** Stack：编号 + 分组名 + 技术标签（带品牌图标，链接到官网） */
export function StackPanel({ stack }: { stack: StackGroup[] }) {
  if (stack.length === 0) return null;

  return (
    <Panel id="stack" title="Stack">
      <div className="relative [--badge-height:--spacing(6)] [--col-left-width:--spacing(48)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-(--col-left-width) -z-1 w-px border-r border-dashed border-line max-sm:hidden"
        />

        {stack.map((group, index) => (
          <div
            key={`${group.label}-${index}`}
            className="grid items-start gap-y-2 border-b border-line py-4 last:border-none sm:grid-cols-[var(--col-left-width)_1fr]"
          >
            <div className="pl-4 text-sm/(--badge-height)">
              <span className="mr-1.5 font-mono text-muted-foreground/80 select-none">
                {String(index + 1).padStart(2, "0")}
              </span>
              {group.label}
            </div>

            <ul className="flex flex-wrap gap-1.5 px-4">
              {group.items.map((name) => {
                const tech = lookupTech(name);
                const content = (
                  <>
                    {tech ? (
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-3.5">
                        <path d={tech.path} />
                      </svg>
                    ) : null}
                    {name}
                  </>
                );
                return (
                  <li key={name} className="flex">
                    {tech ? (
                      <a
                        href={tech.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={PILL_CLASS}
                      >
                        {content}
                      </a>
                    ) : (
                      <span className={PILL_CLASS}>{content}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  );
}
