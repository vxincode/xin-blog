import { type NextRequest } from "next/server";
import { ApiError, handle, ok } from "@/server/lib/response";
import { getAiSettings } from "@/server/services/ai";
import { getAdjacentPosts, getPostBySlug, getRelatedPosts } from "@/server/services/posts";

/** 文章详情：返回 Markdown 原文、渲染后的 HTML、目录、上下篇与相关文章 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  return handle(async () => {
    const { slug } = await context.params;
    const post = await getPostBySlug(slug);
    if (!post) throw new ApiError("文章不存在", 404);

    const [{ prev, next }, related, ai] = await Promise.all([
      getAdjacentPosts(post),
      getRelatedPosts(post),
      getAiSettings(),
    ]);

    return ok({
      ...post,
      // AI 摘要关闭时，接口里也不返回摘要内容
      ...(ai.enabled ? {} : { aiSummary: "", aiSummaryModel: "", aiSummaryAt: null }),
      prev,
      next,
      related,
    });
  });
}
