import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { ApiError, handle, ok } from "@/server/lib/response";
import { createMedia } from "@/server/services/media";

/** 上传图片：multipart/form-data，字段名 file。写入当前存储驱动并登记到媒体库 */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) throw new ApiError("请选择要上传的图片", 400);

    const created = await createMedia(file);
    return ok(
      {
        id: created.id,
        url: created.url,
        key: created.key,
        name: created.name,
        size: created.size,
        width: created.width,
        height: created.height,
      },
      201,
    );
  });
}
