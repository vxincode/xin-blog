import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { listPosts } from "@/server/services/posts";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.SITE_URL.replace(/\/$/, "");
  const { items } = await listPosts({ page: 1, pageSize: 1000 });

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/blog",
    "/moments",
    "/guestbook",
    "/links",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: path === "" ? 1 : 0.8,
  }));

  const posts: MetadataRoute.Sitemap = items.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...posts];
}
