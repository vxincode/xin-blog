import { type NextRequest } from "next/server";
import { getClientIp, hashIp } from "@/server/lib/ip";
import { ApiError, handle, ok } from "@/server/lib/response";
import { getPostBySlug, incrementViews } from "@/server/services/posts";
import { markOnce } from "@/server/redis";

/** 记录一次浏览：同一 IP 10 分钟内只计一次 */
export async function POST(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  return handle(async () => {
    const { slug } = await context.params;
    const post = await getPostBySlug(slug);
    if (!post) throw new ApiError("文章不存在", 404);

    const ip = hashIp(getClientIp(request));
    const first = await markOnce(`view:${post.id}:${ip}`, 600);
    const views = first ? await incrementViews(post.id) : post.views;
    return ok({ views, counted: first });
  });
}
