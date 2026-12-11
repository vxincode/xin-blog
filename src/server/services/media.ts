import { randomBytes } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { and, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { imageSize } from "image-size";
import { db } from "@/server/db";
import { media, type Media } from "@/server/db/schema";
import { ApiError } from "@/server/lib/response";
import { deleteObject, getStorageSettings, objectUrl, putObject, uploadRoot } from "@/server/services/storage";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const MAX_SIZE = 5 * 1024 * 1024;

/** 文件头魔数：浏览器声明的类型不可信，按内容再核对一次 */
const SIGNATURES: Record<string, (body: Buffer) => boolean> = {
  png: (body) =>
    body.length >= 8 &&
    body.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpg: (body) => body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff,
  gif: (body) => {
    if (body.length < 6) return false;
    const head = body.subarray(0, 6).toString("ascii");
    return head === "GIF87a" || head === "GIF89a";
  },
  webp: (body) =>
    body.length >= 12 &&
    body.subarray(0, 4).toString("ascii") === "RIFF" &&
    body.subarray(8, 12).toString("ascii") === "WEBP",
  avif: (body) => {
    if (body.length < 12 || body.subarray(4, 8).toString("ascii") !== "ftyp") return false;
    const brand = body.subarray(8, 12).toString("ascii");
    return brand === "avif" || brand === "avis";
  },
};

function readDimensions(body: Buffer): { width: number; height: number } {
  try {
    const size = imageSize(body);
    return { width: size.width ?? 0, height: size.height ?? 0 };
  } catch {
    return { width: 0, height: 0 };
  }
}

/** 上传一张图片：写入当前存储驱动，并在媒体库里登记 */
export async function createMedia(file: File): Promise<Media> {
  const extension = ALLOWED_TYPES[file.type];
  if (!extension) throw new ApiError("仅支持 PNG、JPG、WebP、GIF、AVIF 格式的图片", 400);
  if (file.size === 0) throw new ApiError("文件为空", 400);
  if (file.size > MAX_SIZE) throw new ApiError("图片不能超过 5MB", 400);

  // 按月份分目录，避免单目录文件过多
  const month = new Date().toISOString().slice(0, 7);
  const key = `${month}/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${extension}`;
  const body = Buffer.from(await file.arrayBuffer());
  if (!SIGNATURES[extension]?.(body)) {
    throw new ApiError("文件内容与格式不符，请上传真实的图片", 400);
  }
  const { width, height } = readDimensions(body);

  const stored = await putObject(key, body, file.type);
  const settings = await getStorageSettings();

  const [row] = await db
    .insert(media)
    .values({
      key,
      url: stored.url,
      name: file.name,
      mime: file.type,
      size: file.size,
      width,
      height,
      storage: stored.storage,
      bucket: stored.storage === "s3" ? settings.bucket : "",
      endpoint: stored.storage === "s3" ? settings.endpoint : "",
    })
    .returning();

  return row;
}

export interface MediaFilter {
  page?: number;
  pageSize?: number;
  q?: string;
  storage?: string;
}

export async function listMedia(filter: MediaFilter = {}): Promise<{ items: Media[]; total: number }> {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filter.pageSize ?? 24));

  const conditions: SQL[] = [];
  if (filter.storage && filter.storage !== "all") {
    conditions.push(eq(media.storage, filter.storage as "local" | "s3"));
  }
  if (filter.q?.trim()) {
    const keyword = `%${filter.q.trim()}%`;
    const match = or(ilike(media.name, keyword), ilike(media.key, keyword));
    if (match) conditions.push(match);
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(media).where(where);
  const rows = await db
    .select()
    .from(media)
    .where(where)
    .orderBy(desc(media.createdAt), desc(media.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  // 对象存储的访问地址可能随「对外访问地址」的修改而变化，这里按当前配置重新计算。
  // 注意按行自己的 storage 算：切回本地磁盘后，存放在对象存储里的文件仍然要指向 /api/media。
  const settings = await getStorageSettings();
  const items = rows.map((row) =>
    row.storage === "s3" ? { ...row, url: objectUrl(row.key, settings, "s3") } : row,
  );

  return { items, total };
}

export async function getMediaByKey(key: string): Promise<Media | null> {
  const [row] = await db.select().from(media).where(eq(media.key, key)).limit(1);
  return row ?? null;
}

/** 删除媒体库记录，并删除存储里的文件 */
export async function deleteMedia(id: number): Promise<void> {
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!row) throw new ApiError("文件不存在", 404);

  await deleteObject(row.key, row.storage, { bucket: row.bucket, endpoint: row.endpoint });
  await db.delete(media).where(eq(media.id, id));
}

/**
 * 扫描本地上传目录，把还没登记的文件补进媒体库。
 * 用于兼容「接入媒体库之前」就已经上传的图片。
 */
export async function syncLocalMedia(): Promise<number> {
  const root = uploadRoot();
  const existing = new Set(
    (await db.select({ key: media.key }).from(media).where(eq(media.storage, "local"))).map(
      (row) => row.key,
    ),
  );

  let added = 0;

  async function walk(directory: string) {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
        continue;
      }
      if (!entry.isFile()) continue;

      const key = path.relative(root, full).split(path.sep).join("/");
      if (existing.has(key)) continue;

      // 只登记图片，其它文件不进媒体库
      const extension = path.extname(full).toLowerCase();
      const mime = Object.entries(ALLOWED_TYPES).find(([, ext]) => `.${ext}` === extension)?.[0];
      if (!mime) continue;

      const body = await readFile(full);
      const { width, height } = readDimensions(body);

      const inserted = await db
        .insert(media)
        .values({
          key,
          url: `/api/uploads/${key}`,
          name: entry.name,
          mime,
          size: (await stat(full)).size,
          width,
          height,
          storage: "local",
        })
        .onConflictDoNothing({ target: media.key })
        .returning({ id: media.id });
      added += inserted.length;
    }
  }

  await walk(root);
  return added;
}

/** 媒体库用量：文件数与总字节 */
export async function mediaUsage(): Promise<{ count: number; bytes: number }> {
  const [row] = await db
    .select({ count: count(), bytes: sql<number>`coalesce(sum(${media.size}), 0)` })
    .from(media);
  return { count: Number(row?.count ?? 0), bytes: Number(row?.bytes ?? 0) };
}
