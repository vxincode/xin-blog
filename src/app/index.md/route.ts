import { env } from "@/server/env";
import { listPosts } from "@/server/services/posts";
import { getProfile } from "@/server/services/settings";

export const dynamic = "force-dynamic";

/** 首页的 Markdown 版本：index.md */
export async function GET() {
  const [profile, posts] = await Promise.all([
    getProfile(),
    listPosts({ page: 1, pageSize: 6, pinnedFirst: true }),
  ]);
  const base = env.SITE_URL.replace(/\/$/, "");

  const lines = [
    `# ${profile.name}`,
    "",
    profile.bio,
    "",
    "## About",
    "",
    ...profile.intro.map((paragraph) => `${paragraph}\n`),
    "## Stack",
    "",
    ...profile.stack.map((group) => `- **${group.label}**: ${group.items.join(", ")}`),
    "",
    "## Blog",
    "",
    ...posts.items.map(
      (post) => `- [${post.title}](${base}/blog/${post.slug}) — ${post.excerpt}`,
    ),
    "",
  ];

  if (profile.projects.length > 0) {
    lines.push(
      "## Projects",
      "",
      ...profile.projects.map((project) => `- **${project.name}** — ${project.description}`),
      "",
    );
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
