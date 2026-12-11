import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { constants } from "node:fs";
import { access, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/server/env";
import { ApiError } from "@/server/lib/response";
import { getSetting, setSetting } from "@/server/services/settings";

export type StorageDriver = "local" | "s3";

export interface StorageSettings {
  driver: StorageDriver;
  /** S3 兼容地址，例如 http://127.0.0.1:9100 或 https://s3.amazonaws.com */
  endpoint: string;
  region: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  /** 对外访问地址（公网 MinIO 或 CDN）。留空则由应用代理：/api/media/<key> */
  publicUrl: string;
  /** MinIO 需要开启（路径风格）；AWS S3 一般关闭 */
  pathStyle: boolean;
  /** 存储桶不存在时自动创建 */
  autoCreateBucket: boolean;
}

const STORAGE_KEY = "storage";

export const defaultStorageSettings: StorageSettings = {
  driver: env.STORAGE_DRIVER,
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  bucket: env.S3_BUCKET,
  accessKey: env.S3_ACCESS_KEY,
  secretKey: env.S3_SECRET_KEY,
  publicUrl: env.S3_PUBLIC_URL,
  pathStyle: env.S3_PATH_STYLE,
  autoCreateBucket: env.S3_AUTO_CREATE_BUCKET,
};

export async function getStorageSettings(): Promise<StorageSettings> {
  return getSetting<StorageSettings>(STORAGE_KEY, defaultStorageSettings);
}

export async function updateStorageSettings(patch: Partial<StorageSettings>): Promise<StorageSettings> {
  const current = await getStorageSettings();
  return setSetting<StorageSettings>(STORAGE_KEY, { ...current, ...patch });
}

const EXTENSION_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

export function guessType(key: string): string {
  return EXTENSION_TYPES[path.extname(key).toLowerCase()] ?? "application/octet-stream";
}

export function uploadRoot(): string {
  return path.resolve(env.UPLOAD_DIR);
}

/** 防止通过 ../ 越出上传目录 */
function resolveLocal(key: string): string {
  const root = uploadRoot();
  const target = path.resolve(root, key);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new ApiError("文件不存在", 404);
  }
  return target;
}

interface ClientCache {
  signature: string;
  client: S3Client;
}

let clientCache: ClientCache | null = null;

function createClient(settings: StorageSettings): S3Client {
  return new S3Client({
    region: settings.region || "us-east-1",
    endpoint: settings.endpoint || undefined,
    forcePathStyle: settings.pathStyle,
    credentials: { accessKeyId: settings.accessKey, secretAccessKey: settings.secretKey },
    // 部分 S3 兼容服务不支持默认的请求体校验和，关掉更稳妥
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    maxAttempts: 2,
  });
}

function getClient(settings: StorageSettings): S3Client {
  const signature = [
    settings.endpoint,
    settings.region,
    settings.accessKey,
    settings.secretKey,
    settings.pathStyle,
  ].join("|");
  if (!clientCache || clientCache.signature !== signature) {
    clientCache = { signature, client: createClient(settings) };
  }
  return clientCache.client;
}

function statusOf(error: unknown): number | undefined {
  return (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
}

function errorName(error: unknown): string {
  return (error as { name?: string })?.name ?? "";
}

/** 存储桶不存在时按需创建 */
async function ensureBucket(client: S3Client, settings: StorageSettings): Promise<void> {
  try {
    await client.send(new HeadBucketCommand({ Bucket: settings.bucket }));
    return;
  } catch (error) {
    if (statusOf(error) !== 404) throw error;
  }

  if (!settings.autoCreateBucket) {
    throw new ApiError(`存储桶 ${settings.bucket} 不存在`, 400);
  }

  await client.send(
    new CreateBucketCommand({
      Bucket: settings.bucket,
      ...(settings.region && settings.region !== "us-east-1"
        ? { CreateBucketConfiguration: { LocationConstraint: settings.region as never } }
        : {}),
    }),
  );
}

/** 把 S3 报错翻译成中文提示 */
function describeS3Error(error: unknown): string {
  const name = errorName(error);
  const code = (error as { Code?: string; code?: string })?.Code ?? (error as { code?: string })?.code ?? "";
  const message = (error as { message?: string })?.message ?? String(error);

  if (name === "InvalidAccessKeyId" || code === "InvalidAccessKeyId") return "Access Key 不正确";
  if (name === "SignatureDoesNotMatch" || code === "SignatureDoesNotMatch") return "Secret Key 不正确";
  if (name === "AccessDenied" || code === "AccessDenied") return "没有访问该存储桶的权限";
  if (name === "NoSuchBucket" || code === "NoSuchBucket") return "存储桶不存在";
  // HeadBucket 之类的命令拿不到具名异常，只能看状态码
  const status = statusOf(error);
  if (status === 401 || status === 403) return "Access Key / Secret Key 不正确，或没有访问该存储桶的权限";
  if (status === 404) return "存储桶不存在";
  if (name === "TimeoutError" || /timed? ?out/i.test(message)) return "连接超时，请检查 Endpoint 是否可访问";
  if (code === "ECONNREFUSED" || code === "ENOTFOUND" || code === "EAI_AGAIN") {
    return "无法连接到 Endpoint，请检查地址与网络";
  }
  if (name === "Unknown" || !name) {
    return `对象存储返回了未知错误${status ? `（HTTP ${status}）` : ""}`;
  }
  return `${name}：${message}`;
}

/**
 * 对象对外访问地址。
 * storage 是对象实际所在的驱动（媒体库里的行自带），不传才按当前驱动。
 * 切换驱动不能让已经上传到对象存储的文件变成坏链接，所以这里看的是对象自己的位置。
 */
export function objectUrl(
  key: string,
  settings: StorageSettings,
  storage: StorageDriver = settings.driver,
): string {
  if (storage !== "s3") return `/api/uploads/${key}`;
  const base = settings.publicUrl.trim().replace(/\/+$/, "");
  return base ? `${base}/${key}` : `/api/media/${key}`;
}

export interface PutResult {
  key: string;
  url: string;
  storage: StorageDriver;
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<PutResult> {
  const settings = await getStorageSettings();

  if (settings.driver === "s3") {
    if (!settings.endpoint || !settings.bucket || !settings.accessKey || !settings.secretKey) {
      throw new ApiError("对象存储配置不完整，请先在「设置 → 对象存储」里填写", 400);
    }
    const client = getClient(settings);
    await ensureBucket(client, settings);
    await client.send(
      new PutObjectCommand({
        Bucket: settings.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return { key, url: objectUrl(key, settings), storage: "s3" };
  }

  const target = resolveLocal(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, body);
  return { key, url: objectUrl(key, settings), storage: "local" };
}

/** 对象所在的桶与地址：媒体库在上传时记下来，读取 / 删除时优先用它，避免之后改配置读错或删错对象 */
export interface ObjectLocation {
  bucket?: string;
  endpoint?: string;
}

function withLocation(settings: StorageSettings, location?: ObjectLocation): StorageSettings {
  const endpoint = location?.endpoint?.trim() || settings.endpoint;
  const bucket = location?.bucket?.trim() || settings.bucket;
  if (endpoint === settings.endpoint && bucket === settings.bucket) return settings;
  return { ...settings, endpoint, bucket };
}

function assertS3Configured(settings: StorageSettings): void {
  if (!settings.endpoint || !settings.bucket || !settings.accessKey || !settings.secretKey) {
    throw new ApiError("对象存储配置不完整，无法读取或删除对象存储里的文件", 503);
  }
}

export async function deleteObject(
  key: string,
  storage: StorageDriver,
  location?: ObjectLocation,
): Promise<void> {
  if (storage === "s3") {
    const settings = withLocation(await getStorageSettings(), location);
    assertS3Configured(settings);
    const client = getClient(settings);
    await client.send(new DeleteObjectCommand({ Bucket: settings.bucket, Key: key }));
    return;
  }
  await rm(resolveLocal(key), { force: true });
}

export async function getObject(
  key: string,
  storage: StorageDriver,
  location?: ObjectLocation,
): Promise<{ body: Buffer; type: string }> {
  if (storage === "s3") {
    const settings = withLocation(await getStorageSettings(), location);
    assertS3Configured(settings);
    const client = getClient(settings);
    const result = await client.send(new GetObjectCommand({ Bucket: settings.bucket, Key: key }));
    if (!result.Body) throw new ApiError("文件不存在", 404);
    const bytes = await result.Body.transformToByteArray();
    return { body: Buffer.from(bytes), type: result.ContentType || guessType(key) };
  }

  try {
    return { body: await readFile(resolveLocal(key)), type: guessType(key) };
  } catch {
    throw new ApiError("文件不存在", 404);
  }
}

/** 读取本地上传目录里的文件（即使当前驱动已切到对象存储，旧图片也要能访问） */
export async function readLocalObject(segments: string[]): Promise<{ body: Buffer; type: string }> {
  if (segments.length === 0) throw new ApiError("文件不存在", 404);
  return getObject(segments.join("/"), "local");
}

/** 本地上传目录的用量：文件数与总字节 */
export async function localStorageUsage(): Promise<{ files: number; bytes: number }> {
  const root = uploadRoot();
  let files = 0;
  let bytes = 0;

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
      } else if (entry.isFile()) {
        files += 1;
        bytes += (await stat(full)).size;
      }
    }
  }

  await walk(root);
  return { files, bytes };
}

/** 测试存储是否可用；传入 settings 时用传入的配置（保存前先试） */
export async function testStorageConnection(
  override?: StorageSettings,
): Promise<{ ok: boolean; message: string }> {
  const settings = override ?? (await getStorageSettings());

  if (settings.driver === "local") {
    try {
      const root = uploadRoot();
      await mkdir(root, { recursive: true });
      await access(root, constants.W_OK);
      return { ok: true, message: `本地存储可写：${root}` };
    } catch (error) {
      return { ok: false, message: `本地目录不可写：${(error as Error).message}` };
    }
  }

  if (!settings.endpoint || !settings.bucket || !settings.accessKey || !settings.secretKey) {
    return { ok: false, message: "请先填写完整的 Endpoint、存储桶、Access Key 和 Secret Key" };
  }

  try {
    const client = createClient(settings);
    try {
      await client.send(new HeadBucketCommand({ Bucket: settings.bucket }));
      return { ok: true, message: `已连接存储桶 ${settings.bucket}` };
    } catch (error) {
      if (statusOf(error) !== 404) throw error;
      if (!settings.autoCreateBucket) {
        return { ok: false, message: `存储桶 ${settings.bucket} 不存在` };
      }
      await ensureBucket(client, settings);
      return { ok: true, message: `存储桶 ${settings.bucket} 不存在，已自动创建` };
    }
  } catch (error) {
    return { ok: false, message: describeS3Error(error) };
  }
}
