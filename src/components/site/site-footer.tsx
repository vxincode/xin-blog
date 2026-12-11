import Link from "next/link";
import type * as React from "react";
import { siteConfig } from "@/config/site";
import { cn, formatDate } from "@/lib/utils";
import { env } from "@/server/env";
import { getProfile } from "@/server/services/settings";
import { getLastUpdated } from "@/server/services/stats";
import { FooterWordmark } from "./footer-wordmark";
import { PixelLogo } from "./pixel-text";
import { SocialIcon } from "./social-links";

function Cell({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 bg-background px-4 py-3", className)}>
      <dt className="text-[0.625rem]/4 font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export async function SiteFooter() {
  const [profile, lastUpdatedValue] = await Promise.all([getProfile(), getLastUpdated()]);
  // 聚合查询返回的值可能是字符串，统一转成 Date
  const lastUpdated = lastUpdatedValue ? new Date(lastUpdatedValue) : null;
  const host = (() => {
    try {
      return new URL(env.SITE_URL).host;
    } catch {
      return "localhost:3000";
    }
  })();

  const github = profile.socials.find((social) => social.icon === "github");
  const buildSha = process.env.BUILD_SHA?.trim().slice(0, 7);
  const versions = (process.env.BUILD_STACK ?? "").split(",").filter(Boolean);

  return (
    <footer className="max-w-screen overflow-x-clip px-2">
      <div className="mx-auto border-x md:max-w-3xl">
        <div className="screen-line-top screen-line-bottom screen-line-top-border">
          <div className="stripe-divider h-12" />
        </div>

        <div className="relative">
          <div className="screen-line-bottom flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 font-mono text-sm">
            <span className="font-medium">{host}</span>
            <span className="font-sans text-muted-foreground">Personal website.</span>
          </div>

          <dl className="grid grid-cols-2 gap-px bg-line font-mono md:grid-cols-4">
            <Cell label="Crafted by">
              {github ? (
                <a className="link-underline" href={github.href} target="_blank" rel="noopener noreferrer">
                  {profile.name}
                </a>
              ) : (
                profile.name
              )}
            </Cell>

            <Cell label="Build">
              {buildSha ? (
                <span>{buildSha}</span>
              ) : (
                <span className="text-muted-foreground">unavailable</span>
              )}
            </Cell>

            <Cell label="Date">
              {lastUpdated ? (
                <time dateTime={lastUpdated.toISOString()}>{formatDate(lastUpdated)}</time>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </Cell>

            <Cell label="Deployed on">
              <span className="font-sans">{siteConfig.deployedOn}</span>
            </Cell>

            <Cell label="Source code">
              {profile.sourceCode ? (
                <a className="link-underline" href={profile.sourceCode} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </Cell>

            <Cell label="License">
              {profile.license || <span className="text-muted-foreground">—</span>}
            </Cell>

            <Cell label="Typeface">{siteConfig.typeface}</Cell>

            <Cell label="Stack" className="col-span-2">
              {versions.length > 0 ? (
                <ul className="flex flex-col gap-0.5">
                  {versions.map((version) => (
                    <li key={version}>{version}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-muted-foreground">unavailable</span>
              )}
            </Cell>

            <Cell label="Analytics">
              <span className="text-muted-foreground">—</span>
            </Cell>

            <Cell label="For agents">
              <ul className="flex flex-col gap-0.5">
                <li>
                  <a className="link-underline inline-flex min-h-6 items-center" href="/llms.txt">
                    llms.txt
                  </a>
                </li>
                <li>
                  <a className="link-underline inline-flex min-h-6 items-center" href="/index.md">
                    index.md
                  </a>
                </li>
              </ul>
            </Cell>

            {profile.inspiredBy.length > 0 ? (
              <Cell label="Inspired by" className="col-span-2 md:col-span-4">
                <ol className="-mx-4 grid grid-cols-2 gap-x-px gap-y-0.5 font-sans md:grid-cols-4">
                  {profile.inspiredBy.map((item, index) => (
                    <li key={`${item.label}-${index}`} className="flex gap-2 px-4">
                      <span className="font-mono text-muted-foreground">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {item.href ? (
                        <a className="link" href={item.href} target="_blank" rel="noopener noreferrer">
                          {item.label}
                        </a>
                      ) : (
                        item.label
                      )}
                    </li>
                  ))}
                </ol>
              </Cell>
            ) : null}
          </dl>
        </div>

        <div className="screen-line-top h-4" />

        <div className="screen-line-top screen-line-bottom screen-line-bottom-border flex items-center gap-3 px-4 py-3 text-muted-foreground">
          <Link href="/" aria-label="Home" className="mr-auto transition-colors hover:text-foreground">
            <PixelLogo text={profile.brand} className="h-4 w-auto" />
          </Link>
          {github ? (
            <a
              href={github.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Profile"
              className="flex items-center transition-colors hover:text-foreground"
            >
              <SocialIcon icon="github" />
            </a>
          ) : null}
        </div>
      </div>

      {/* 底部大号像素字：通栏显示，平时只有淡描边，鼠标移上去时深色从字母底部漫上来 */}
      <FooterWordmark text={profile.brand} />

      {/* 给固定在视口底部的渐隐遮罩留出位置 */}
      <div className="h-[var(--fade-bottom-height)]" />
      <div className="pb-[env(safe-area-inset-bottom,0)]" />
    </footer>
  );
}
