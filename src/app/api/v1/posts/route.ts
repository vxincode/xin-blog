import { PAGE_SIZE } from "@/config/site";
import { type NextRequest } from "next/server";
import { handle, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { listPosts } from "@/server/services/posts";

/** 文章列表：?page=&pageSize=&category=&tag=&q=&sort=latest|popular|oldest */
export async function GET(request: NextRequest) {
  return handle(async () => {
    const params = request.nextUrl.searchParams;
    const { page, pageSize } = parsePagination(params, PAGE_SIZE);
    const sort = params.get("sort");

    const { items, total } = await listPosts({
      page,
      pageSize,
      categorySlug: params.get("category") ?? undefined,
      tagSlug: params.get("tag") ?? undefined,
      q: params.get("q")?.trim() || undefined,
      sort: sort === "popular" || sort === "oldest" ? sort : "latest",
      pinnedFirst: true,
    });

    return paginated(items, toPagination(page, pageSize, total));
  });
}
