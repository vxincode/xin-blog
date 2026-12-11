import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { ApiError, handle, ok } from "@/server/lib/response";
import { deleteMedia } from "@/server/services/media";

/** 从媒体库删除文件（同时删除存储里的对象） */
export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    const mediaId = Number(id);
    if (!Number.isInteger(mediaId) || mediaId <= 0) throw new ApiError("文件不存在", 404);
    await deleteMedia(mediaId);
    return ok({ success: true });
  });
}
