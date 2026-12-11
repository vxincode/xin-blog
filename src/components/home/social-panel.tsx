import { SocialIcon } from "@/components/site/social-links";
import type { SocialLink } from "@/server/db/schema";
import { NoteArrow } from "./panel";

export function SocialPanel({ socials }: { socials: SocialLink[] }) {
  if (socials.length === 0) return null;

  return (
    <section
      data-slot="panel"
      className="screen-line-top screen-line-bottom border-x screen-line-bottom-border"
    >
      <h2 className="sr-only">Social links</h2>
      <div data-slot="panel-body" className="relative p-4">
        <ul className="flex flex-wrap gap-2">
          {socials.map((social) => {
            const external = /^https?:\/\//i.test(social.href);
            return (
              <li key={`${social.label}-${social.href}`}>
                <a
                  href={social.href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  aria-label={social.label}
                  className="flex size-9 items-center justify-center rounded-md border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <SocialIcon icon={social.icon} />
                  <span className="sr-only">{social.label}</span>
                </a>
              </li>
            );
          })}
        </ul>

        {/* 手写标注：位于栏目左侧，宽屏才显示 */}
        <div
          data-slot="handwritten-note"
          className="pointer-events-none absolute -top-4 right-full mr-4 hidden w-20 flex-col font-handwritten text-xl/none tracking-normal text-muted-foreground select-none xl:flex"
        >
          <span className="-rotate-6">follow me</span>
          <NoteArrow className="size-7 shrink-0 translate-x-3 -scale-x-100 -rotate-6 text-muted-foreground" />
        </div>
      </div>
    </section>
  );
}
