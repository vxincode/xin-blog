import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { clearLogs, writeLog } from "@/server/services/logs";
import { listOpsLogs } from "@/server/services/ops";

/** 日志列表：支持分类、级别与关键字筛选 */
export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const params = request.nextUrl.searchParams;
    const { page, pageSize } = parsePagination(params, 20, 100);
    const { items, total } = await listOpsLogs({
      page,
      pageSize,
      category: params.get("category") ?? undefined,
      level: params.get("level") ?? undefined,
      q: params.get("q") ?? undefined,
    });
    return paginated(items, toPagination(page, pageSize, total));
  });
}

/** 清理日志：带 days 则只删 N 天前的，不带则清空 */
export async function DELETE(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const raw = request.nextUrl.searchParams.get("days");
    const days = raw ? Number(raw) : undefined;
    const deleted = await clearLogs(days && days > 0 ? days : undefined);
    await writeLog("info", "ops", `已清理日志，共 ${deleted} 条`, {
      days: days ?? "all",
      deleted,
    });
    return ok({ deleted, days: days ?? null });
  });
}
