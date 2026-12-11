import { eq } from "drizzle-orm";
import { homeDefaults, siteConfig } from "@/config/site";
import { db } from "@/server/db";
import { siteSettings, type SiteProfile } from "@/server/db/schema";
import { cacheDel, cacheGet, cacheSet } from "@/server/redis";

const PROFILE_KEY = "profile";
const CACHE_KEY = "cache:site:profile";

export const defaultProfile: SiteProfile = {
  name: siteConfig.name,
  brand: siteConfig.brand,
  tagline: siteConfig.tagline,
  description: siteConfig.description,
  bio: siteConfig.bio,
  avatar: "",
  location: siteConfig.location,
  email: siteConfig.email,
  socials: [
    { label: "GitHub", href: "https://github.com", icon: "github" },
    { label: "RSS", href: "/rss.xml", icon: "rss" },
    { label: "邮件", href: `mailto:${siteConfig.email}`, icon: "mail" },
  ],
  blogHeading: siteConfig.blogHeading,
  guestbookIntro: siteConfig.guestbookIntro,
  linksIntro: siteConfig.linksIntro,
  linksApplyHint: siteConfig.linksApplyHint,
  commentModeration: false,
  icp: "",
  intro: [...homeDefaults.intro],
  stack: homeDefaults.stack.map((group) => ({ ...group, items: [...group.items] })),
  education: homeDefaults.education.map((item) => ({ ...item, bullets: [...item.bullets] })),
  projects: homeDefaults.projects.map((project) => ({
    ...project,
    detail: [...project.detail],
    links: [...project.links],
    tags: [...project.tags],
  })),
  githubUsername: homeDefaults.githubUsername,
  sourceCode: homeDefaults.sourceCode,
  license: homeDefaults.license,
  inspiredBy: homeDefaults.inspiredBy.map((link) => ({ ...link })),
};

export async function getProfile(): Promise<SiteProfile> {
  const cached = await cacheGet<SiteProfile>(CACHE_KEY);
  if (cached) return { ...defaultProfile, ...cached };

  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, PROFILE_KEY)).limit(1);
  const stored = (row?.value ?? {}) as Partial<SiteProfile>;
  const profile: SiteProfile = { ...defaultProfile, ...stored };
  await cacheSet(CACHE_KEY, profile, 3600);
  return profile;
}

export async function updateProfile(patch: Partial<SiteProfile>): Promise<SiteProfile> {
  const current = await getProfile();
  const next: SiteProfile = { ...current, ...patch };

  await db
    .insert(siteSettings)
    .values({ key: PROFILE_KEY, value: next, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value: next, updatedAt: new Date() },
    });

  await cacheDel(CACHE_KEY);
  return next;
}

const SECTION_CACHE_PREFIX = "cache:site:setting:";

/**
 * 读取一个设置分区（storage / smtp / ops 等）。
 * 数据库里没有该分区时返回默认值；已有值与默认值合并，兼容以后新增的字段。
 */
export async function getSetting<T extends object>(key: string, defaults: T): Promise<T> {
  const cacheKey = `${SECTION_CACHE_PREFIX}${key}`;
  const cached = await cacheGet<T>(cacheKey);
  if (cached) return { ...defaults, ...cached };

  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, key)).limit(1);
  const stored = (row?.value ?? {}) as Partial<T>;
  const value = { ...defaults, ...stored } as T;
  await cacheSet(cacheKey, value, 3600);
  return value;
}

/** 整体覆盖一个设置分区 */
export async function setSetting<T extends object>(key: string, value: T): Promise<T> {
  await db
    .insert(siteSettings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value, updatedAt: new Date() },
    });

  await cacheDel(`${SECTION_CACHE_PREFIX}${key}`);
  return value;
}
