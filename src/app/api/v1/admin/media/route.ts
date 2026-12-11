import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { listMedia } from "@/server/services/media";

/** 媒体库列表：分页 + 关键字 + 存储位置筛选 */
export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const { searchParams } = request.nextUrl;
    const { page, pageSize } = parsePagination(searchParams, 24, 100);

    const { items, total } = await listMedia({
      page,
      pageSize,
      q: searchParams.get("q") ?? undefined,
      storage: searchParams.get("storage") ?? undefined,
    });

    return paginated(items, toPagination(page, pageSize, total));
  });
}
