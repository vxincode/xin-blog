import { MOMENTS_PAGE_SIZE } from "@/config/site";
import { type NextRequest } from "next/server";
import { handle, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { listMoments } from "@/server/services/moments";

/** 说说列表 */
export async function GET(request: NextRequest) {
  return handle(async () => {
    const { page, pageSize } = parsePagination(request.nextUrl.searchParams, MOMENTS_PAGE_SIZE);
    const { items, total } = await listMoments({ page, pageSize });
    return paginated(items, toPagination(page, pageSize, total));
  });
}
