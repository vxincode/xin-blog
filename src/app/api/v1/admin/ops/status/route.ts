import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getSystemStatus } from "@/server/services/ops";

/** 系统状态：应用、数据库、Redis、存储、日志与备份 */
export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    return ok(await getSystemStatus());
  });
}
