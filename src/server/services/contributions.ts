import { sql } from "drizzle-orm";
import { siteConfig } from "@/config/site";
import { db } from "@/server/db";
import { moments, posts } from "@/server/db/schema";
import { cacheGet, cacheSet } from "@/server/redis";

export interface ContributionDay {
  date: string;
  /** 0–4，热力图深浅 */
  level: number;
  count?: number;
}

export interface Contributions {
  days: ContributionDay[];
  total: number;
  source: "github" | "local";
}

const WEEKS = 53;

function toLevel(count: number): number {
  if (count <= 0) return 0;
  if (count < 2) return 1;
  if (count < 4) return 2;
  if (count < 7) return 3;
  return 4;
}

/** 站点时区下的今天（UTC 零点，便于按天做加减） */
function todayInSiteTimezone(): Date {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone: siteConfig.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .split("-")
    .map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!));
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 抓取 GitHub 公开的贡献日历（无需 Token）；失败返回 null */
async function fromGitHub(username: string): Promise<Contributions | null> {
  try {
    const response = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions`,
      {
        headers: { Accept: "text/html", "User-Agent": "blog-contributions" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 3600 },
      },
    );
    if (!response.ok) return null;
    const html = await response.text();

    const days: ContributionDay[] = [];
    for (const tag of html.match(/<td\b[^>]*>/g) ?? []) {
      const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(tag)?.[1];
      const level = /data-level="(\d)"/.exec(tag)?.[1];
      if (date && level) days.push({ date, level: Number(level) });
    }
    if (days.length < 300) return null;
    days.sort((a, b) => a.date.localeCompare(b.date));

    // 每天的贡献数在单元格的无障碍文案里，顺序与单元格一致
    const counts = [
      ...html.matchAll(/(No|\d[\d,]*)\s+contributions?\s+on\s+[A-Z][a-z]+\s+\d+(?:st|nd|rd|th)\./g),
    ].map((match) => (match[1] === "No" ? 0 : Number(match[1]!.replace(/,/g, ""))));
    if (counts.length === days.length) {
      days.forEach((day, index) => {
        day.count = counts[index];
      });
    }

    const totalText = /([\d,]+)\s+contributions?\s+in the last year/.exec(html)?.[1];
    const total = totalText
      ? Number(totalText.replace(/,/g, ""))
      : days.reduce((sum, day) => sum + (day.count ?? (day.level > 0 ? 1 : 0)), 0);

    return { days, total, source: "github" };
  } catch {
    return null;
  }
}

/** 没有配置 GitHub 时的数据源：本站最近一年的发文与说说 */
async function fromSite(): Promise<Contributions> {
  const timezone = siteConfig.timezone;
  const today = todayInSiteTimezone();
  // 从本周周日往前推 52 周
  const start = new Date(today.getTime() - (today.getUTCDay() + (WEEKS - 1) * 7) * 86_400_000);
  const since = new Date(start.getTime() - 86_400_000);

  const result = await db.execute(sql`
    SELECT to_char(day, 'YYYY-MM-DD') AS date, count(*)::int AS count
    FROM (
      SELECT date_trunc('day', ${posts.publishedAt} AT TIME ZONE ${timezone}) AS day
      FROM ${posts}
      WHERE ${posts.status} = 'published' AND ${posts.publishedAt} >= ${since}
      UNION ALL
      SELECT date_trunc('day', ${moments.createdAt} AT TIME ZONE ${timezone}) AS day
      FROM ${moments}
      WHERE ${moments.createdAt} >= ${since}
    ) AS activity
    GROUP BY day
  `);

  const counts = new Map<string, number>();
  for (const row of result.rows as Array<{ date: string; count: number }>) {
    counts.set(row.date, Number(row.count));
  }

  const days: ContributionDay[] = [];
  let total = 0;
  for (let index = 0; index < WEEKS * 7; index += 1) {
    const date = new Date(start.getTime() + index * 86_400_000);
    if (date.getTime() > today.getTime()) break;
    const key = dateKey(date);
    const count = counts.get(key) ?? 0;
    total += count;
    days.push({ date: key, level: toLevel(count), count });
  }

  return { days, total, source: "local" };
}

/** 首页热力图数据：配置了 GitHub 用户名就用 GitHub，否则用本站数据 */
export async function getContributions(githubUsername: string): Promise<Contributions> {
  const username = githubUsername.trim();
  if (username) {
    const cacheKey = `cache:contributions:github:${username}`;
    const cached = await cacheGet<Contributions>(cacheKey);
    if (cached) return cached;
    const data = await fromGitHub(username);
    if (data) {
      await cacheSet(cacheKey, data, 3600);
      return data;
    }
  }
  return fromSite();
}
