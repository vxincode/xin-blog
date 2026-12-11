import { env } from "@/server/env";
import { listLinks } from "@/server/services/links";
import { listPosts } from "@/server/services/posts";
import { getProfile } from "@/server/services/settings";

export const dynamic = "force-dynamic";

/** 给大模型与代理的站点索引：llms.txt */
export async function GET() {
  const [profile, posts, links] = await Promise.all([
    getProfile(),
    listPosts({ page: 1, pageSize: 50 }),
    listLinks("approved"),
  ]);
  const base = env.SITE_URL.replace(/\/$/, "");

  const lines = [
    `# ${profile.name}`,
    "",
    `> ${profile.description}`,
    "",
    profile.bio,
    "",
    "## Posts",
    "",
    ...posts.items.map(
      (post) => `- [${post.title}](${base}/blog/${post.slug}): ${post.excerpt}`,
    ),
    "",
    "## Pages",
    "",
    `- [Blog](${base}/blog)`,
    `- [Moments](${base}/moments)`,
    `- [Guestbook](${base}/guestbook)`,
    `- [Links](${base}/links)`,
    "",
  ];

  if (links.length > 0) {
    lines.push("## Links", "", ...links.map((link) => `- [${link.name}](${link.url}): ${link.description}`), "");
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
