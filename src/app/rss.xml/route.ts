import { env } from "@/server/env";
import { listPosts } from "@/server/services/posts";
import { getProfile } from "@/server/services/settings";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const [profile, { items }] = await Promise.all([
    getProfile(),
    listPosts({ page: 1, pageSize: 30 }),
  ]);
  const siteUrl = env.SITE_URL.replace(/\/$/, "");

  const itemsXml = items
    .map((post) => {
      const url = `${siteUrl}/blog/${post.slug}`;
      return [
        "<item>",
        `<title>${escapeXml(post.title)}</title>`,
        `<link>${escapeXml(url)}</link>`,
        `<guid>${escapeXml(url)}</guid>`,
        `<pubDate>${(post.publishedAt ?? post.createdAt).toUTCString()}</pubDate>`,
        `<description>${escapeXml(post.excerpt)}</description>`,
        "</item>",
      ].join("");
    })
    .join("");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "<channel>",
    `<title>${escapeXml(profile.name)}</title>`,
    `<link>${escapeXml(siteUrl)}</link>`,
    `<description>${escapeXml(profile.description)}</description>`,
    "<language>zh-CN</language>",
    itemsXml,
    "</channel>",
    "</rss>",
  ].join("");

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
