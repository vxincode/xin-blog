import { Rss } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getProfile } from "@/server/services/settings";
import { CommandMenu } from "./command-menu";
import { NavLinks } from "./nav-links";
import { PixelLogo } from "./pixel-text";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const profile = await getProfile();
  const nav = [...siteConfig.nav];

  return (
    <header className="sticky top-0 z-50 max-w-screen overflow-x-clip bg-background px-2">
      <div className="screen-line-top screen-line-bottom screen-line-bottom-border mx-auto flex h-[var(--header-height)] items-center gap-2 border-x pr-2 pl-4 md:max-w-3xl">
        <Link href="/" aria-label="回到首页" className="shrink-0 select-none">
          <PixelLogo text={profile.brand} title={profile.name} className="h-6 w-auto" />
        </Link>

        <div className="flex-1" />

        <NavLinks items={nav} className="max-sm:hidden" />

        <div className="flex items-center">
          <span className="mx-2 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
          <CommandMenu nav={nav} />
          <span className="mx-2 h-5 w-px bg-border" aria-hidden="true" />
          <a
            href="/rss.xml"
            aria-label="RSS 订阅"
            title="RSS 订阅"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Rss className="size-4" />
          </a>
          <span className="mx-2 h-5 w-px bg-border" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
