import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { writeLog } from "@/server/services/logs";
import { clearCache } from "@/server/services/ops";
import { cacheScopeSchema } from "@/server/validators/ops";

/** 按范围清理 Redis 缓存（不会删除 session:*） */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const { scope } = cacheScopeSchema.parse(await request.json());
    const result = await clearCache(scope);
    await writeLog("info", "ops", `已清理缓存（${scope}），共 ${result.deleted} 个键`, {
      scope: result.scope,
      deleted: result.deleted,
      scanned: result.scanned,
    });
    return ok(result);
  });
}
