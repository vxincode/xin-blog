import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { syncLocalMedia } from "@/server/services/media";

/** 扫描本地上传目录，把未登记的文件补进媒体库 */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const added = await syncLocalMedia();
    return ok({ added });
  });
}
