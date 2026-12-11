import { initial } from "@/lib/utils";
import type { SiteProfile } from "@/server/db/schema";
import { PixelHero } from "@/components/site/pixel-hero";
import { canRenderPixelText } from "@/components/site/pixel-text";
import { HeroBio } from "@/components/site/hero-bio";
import { NoteArrow } from "@/components/home/panel";
import { VerifiedBadge } from "@/components/site/verified-badge";

export function Hero({ profile }: { profile: SiteProfile }) {
  return (
    <div className="screen-line-bottom grid grid-cols-[auto_1fr] grid-rows-[1fr_auto] overflow-y-clip border-x screen-line-bottom-border">
      <figure className="relative col-span-2 p-2 sm:col-span-1 sm:col-start-2 sm:p-4">
        {canRenderPixelText(profile.brand) ? (
          <PixelHero text={profile.brand} />
        ) : (
          <div className="font-heading text-6xl font-medium tracking-tight sm:text-8xl">
            {profile.brand}
          </div>
        )}

        {/* 手写提示：位于首屏右侧，宽屏才显示 */}
        <div
          data-slot="handwritten-note"
          className="pointer-events-none absolute bottom-20 left-full hidden w-36 flex-col font-handwritten text-xl/none tracking-normal text-muted-foreground select-none xl:flex"
        >
          <NoteArrow className="size-8 shrink-0 -scale-y-100 -rotate-6 text-muted-foreground" />
          <span className="ml-3 -rotate-6">
            follows your cursor
            <span className="block">click for a sound</span>
          </span>
        </div>

        <figcaption className="pointer-events-none absolute right-2 bottom-2 text-sm/none tracking-wide text-[color-mix(in_oklab,var(--muted-foreground)_60%,var(--background))] tabular-nums">
          Fig. 1.
        </figcaption>
      </figure>

      {/* 头像列：宽屏下跨两行并贴底，与右侧的像素字部分重叠 */}
      <div className="flex flex-col sm:row-span-2 sm:row-start-1">
        <div className="screen-line-top mt-auto shrink-0 border-r border-line">
          <div className="mx-0.5 my-[3px] flex">
            {profile.avatar ? (
              // 头像由站长自行配置，域名不固定，这里直接用 img
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar}
                alt={profile.name}
                className="relative size-30 rounded-full object-cover select-none inset-ring-1 inset-ring-foreground/30 min-[24rem]:size-32 sm:size-40 dark:inset-ring-foreground/10"
              />
            ) : (
              <div className="relative flex size-30 items-center justify-center rounded-full bg-muted font-mono text-4xl text-muted-foreground select-none inset-ring-1 inset-ring-foreground/30 min-[24rem]:size-32 sm:size-40 dark:inset-ring-foreground/10">
                {initial(profile.name)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 名称与简介 */}
      <div className="flex flex-col">
        <div className="z-1 mt-auto border-t border-line">
          <div className="flex -translate-x-px items-center gap-2 pl-4">
            <h1 className="-translate-y-px text-[2rem]/none font-medium tracking-tight">
              {profile.name}
            </h1>
            <VerifiedBadge />
          </div>
          <div className="h-12.5 border-t border-line py-1 pl-4 sm:h-9">
            <HeroBio text={profile.bio} />
          </div>
        </div>
      </div>
    </div>
  );
}
