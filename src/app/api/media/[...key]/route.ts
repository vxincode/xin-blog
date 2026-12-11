import { ApiError, handle } from "@/server/lib/response";
import { getMediaByKey } from "@/server/services/media";
import { getObject } from "@/server/services/storage";

/**
 * 对象存储的读取代理：只在「对外访问地址」留空时使用。
 * 只代理媒体库里登记过的对象，避免把应用变成任意读取存储桶的跳板。
 */
export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  return handle(async () => {
    const { key } = await context.params;
    const objectKey = key.join("/");

    const row = await getMediaByKey(objectKey);
    if (!row || row.storage !== "s3") throw new ApiError("文件不存在", 404);

    let object: { body: Buffer; type: string };
    try {
      object = await getObject(objectKey, "s3", { bucket: row.bucket, endpoint: row.endpoint });
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const name = (error as { name?: string })?.name;
      const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
      if (name === "NoSuchKey" || status === 404) throw new ApiError("文件不存在", 404);
      throw error;
    }

    const { body, type } = object;
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
