import { safeDecode } from "@/lib/utils";
import { getPostBySlug } from "@/server/services/posts";

export const dynamic = "force-dynamic";

/**
 * 文章的 Markdown 版本，供「Copy page」与各类 AI 工具读取。
 * 对外地址是 /blog/<slug>.md（见 next.config.ts 的 rewrites）。
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const post = await getPostBySlug(safeDecode(slug));
  if (!post) return new Response("Not Found", { status: 404 });

  const lines = [`# ${post.title}`, ""];
  if (post.excerpt) lines.push(post.excerpt, "");
  lines.push(post.content.trim(), "");
  lines.push(`Last updated on ${post.updatedAt.toISOString().slice(0, 10)}`);

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
