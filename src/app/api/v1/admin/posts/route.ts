import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { createPost, listPosts } from "@/server/services/posts";
import { parseOptionalDate, postSchema } from "@/server/validators";

/** 后台文章列表：?status=all|published|draft&category=&q=&page=&pageSize= */
export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const params = request.nextUrl.searchParams;
    const { page, pageSize } = parsePagination(params, 20, 100);
    const status = params.get("status");
    const sort = params.get("sort");

    const { items, total } = await listPosts({
      page,
      pageSize,
      status: status === "published" || status === "draft" ? status : "all",
      categorySlug: params.get("category") ?? undefined,
      q: params.get("q")?.trim() || undefined,
      sort: sort === "popular" || sort === "oldest" ? sort : "latest",
    });

    return paginated(items, toPagination(page, pageSize, total));
  });
}

export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const input = postSchema.parse(await request.json());
    const post = await createPost({
      ...input,
      publishedAt: parseOptionalDate(input.publishedAt),
    });
    return ok(post, 201);
  });
}
