import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PoolClient } from "pg";
import { asc, count, eq } from "drizzle-orm";
import { db, pool } from "@/server/db";
import * as schema from "@/server/db/schema";
import { env } from "@/server/env";
import { ApiError } from "@/server/lib/response";
import { redis } from "@/server/redis";
import { countLogs, listLogs, writeLog, type LogFilter } from "@/server/services/logs";
import { mediaUsage } from "@/server/services/media";
import { getSetting, setSetting } from "@/server/services/settings";
import {
  getStorageSettings,
  localStorageUsage,
  testStorageConnection,
} from "@/server/services/storage";

const TIMEZONE = env.SITE_TIMEZONE;

/** 备份里包含的表（不含日志），顺序即外键依赖顺序：先插父表 */
const BACKUP_TABLES = [
  "users",
  "categories",
  "posts",
  "tags",
  "post_tags",
  "moments",
  "messages",
  "links",
  "site_settings",
  "media",
] as const;

type BackupTable = (typeof BACKUP_TABLES)[number];

/** 有自增主键的表，恢复后需要重置序列 */
const SERIAL_TABLES: BackupTable[] = [
  "users",
  "categories",
  "posts",
  "tags",
  "moments",
  "messages",
  "links",
  "media",
];

/** 各表的列（drizzle 的驼峰名），插入时再转成数据库的蛇形名 */
const TABLE_COLUMNS: Record<BackupTable, string[]> = {
  users: ["id", "username", "passwordHash", "displayName", "role", "createdAt", "updatedAt"],
  categories: ["id", "name", "slug", "description", "sortOrder", "createdAt"],
  posts: [
    "id",
    "title",
    "slug",
    "excerpt",
    "content",
    "contentHtml",
    "toc",
    "cover",
    "categoryId",
    "status",
    "pinned",
    "views",
    "wordCount",
    "readingTime",
    "aiSummary",
    "aiSummaryModel",
    "aiSummaryAt",
    "publishedAt",
    "createdAt",
    "updatedAt",
  ],
  tags: ["id", "name", "slug"],
  post_tags: ["postId", "tagId"],
  moments: ["id", "content", "images", "location", "mood", "pinned", "createdAt", "updatedAt"],
  messages: [
    "id",
    "postId",
    "parentId",
    "nickname",
    "email",
    "website",
    "avatar",
    "content",
    "isAdmin",
    "status",
    "ipHash",
    "createdAt",
  ],
  links: ["id", "name", "url", "avatar", "description", "category", "sortOrder", "status", "createdAt"],
  site_settings: ["key", "value", "updatedAt"],
  media: ["id", "key", "url", "name", "mime", "size", "width", "height", "storage", "createdAt"],
};

/** jsonb 列：pg 会把 JS 数组当成 PostgreSQL 数组字面量，这里必须自己 JSON.stringify */
const JSON_COLUMNS: Partial<Record<BackupTable, string[]>> = {
  posts: ["toc"],
  moments: ["images"],
  site_settings: ["value"],
};

export interface OpsSettings {
  /** 是否开启每日自动备份 */
  autoBackup: boolean;
  /** 每天的备份时间，HH:mm */
  backupTime: string;
  /** 保留最近多少份备份 */
  backupKeep: number;
  /** 是否自动清理旧备份与旧日志 */
  cleanupEnabled: boolean;
  /** 日志保留天数 */
  logsKeepDays: number;
}

export const defaultOpsSettings: OpsSettings = {
  autoBackup: false,
  backupTime: "03:00",
  backupKeep: 7,
  cleanupEnabled: true,
  logsKeepDays: 30,
};

const OPS_SETTINGS_KEY = "ops";

export async function getOpsSettings(): Promise<OpsSettings> {
  return getSetting<OpsSettings>(OPS_SETTINGS_KEY, defaultOpsSettings);
}

export async function updateOpsSettings(patch: Partial<OpsSettings>): Promise<OpsSettings> {
  const current = await getOpsSettings();
  const next = { ...current, ...patch };
  return setSetting<OpsSettings>(OPS_SETTINGS_KEY, next);
}

/* -------------------------------------------------------------------------- */
/*                                 状态检查                                    */
/* -------------------------------------------------------------------------- */

export interface StatusCheck {
  ok: boolean;
  detail: string;
}

export interface SystemStatus {
  checkedAt: string;
  app: StatusCheck & {
    version: string;
    node: string;
    platform: string;
    uptimeSeconds: number;
    memory: { rss: number; heapUsed: number; heapTotal: number };
  };
  database: StatusCheck & {
    latencyMs: number;
    sizeBytes: number;
    tables: Record<string, number>;
  };
  redis: StatusCheck & { latencyMs: number; keys: number; memoryBytes: number };
  storage: StatusCheck & {
    driver: string;
    local: { files: number; bytes: number };
    media: { count: number; bytes: number };
    objectStorage: { ok: boolean; message: string };
  };
  logs: StatusCheck & { count: number };
  backups: StatusCheck & { count: number; bytes: number };
}

function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return String(error);
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** index;
  return `${value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${minutes} 分钟`;
  return `${minutes} 分钟`;
}

async function readAppVersion(): Promise<string> {
  try {
    const raw = await readFile(path.join(process.cwd(), "package.json"), "utf-8");
    const parsed = JSON.parse(raw) as { version?: string };
    return parsed.version ?? "unknown";
  } catch {
    return "unknown";
  }
}

async function checkApp(): Promise<SystemStatus["app"]> {
  try {
    const uptimeSeconds = Math.floor(process.uptime());
    const memory = process.memoryUsage();
    return {
      ok: true,
      detail: `Node ${process.version} · 已运行 ${formatDuration(uptimeSeconds)}`,
      version: await readAppVersion(),
      node: process.version,
      platform: `${process.platform} ${process.arch}`,
      uptimeSeconds,
      memory: {
        rss: memory.rss,
        heapUsed: memory.heapUsed,
        heapTotal: memory.heapTotal,
      },
    };
  } catch (error) {
    return {
      ok: false,
      detail: errorText(error),
      version: "unknown",
      node: process.version,
      platform: `${process.platform} ${process.arch}`,
      uptimeSeconds: Math.floor(process.uptime()),
      memory: { rss: 0, heapUsed: 0, heapTotal: 0 },
    };
  }
}

async function checkDatabase(): Promise<SystemStatus["database"]> {
  const started = Date.now();
  try {
    const sizeResult = await pool.query<{ size: number }>(
      "SELECT pg_database_size(current_database())::bigint AS size",
    );
    const tables: Record<string, number> = {
      users: await countRows("users"),
      categories: await countRows("categories"),
      posts: await countRows("posts"),
      tags: await countRows("tags"),
      post_tags: await countRows("post_tags"),
      moments: await countRows("moments"),
      messages: await countRows("messages"),
      links: await countRows("links"),
      site_settings: await countRows("site_settings"),
      media: await countRows("media"),
      logs: await countRows("logs"),
    };
    const latencyMs = Date.now() - started;
    const sizeBytes = Number(sizeResult.rows[0]?.size ?? 0);
    return {
      ok: true,
      detail: `连通正常，延迟 ${latencyMs}ms`,
      latencyMs,
      sizeBytes,
      tables,
    };
  } catch (error) {
    return {
      ok: false,
      detail: errorText(error),
      latencyMs: Date.now() - started,
      sizeBytes: 0,
      tables: {},
    };
  }
}

async function countRows(table: string): Promise<number> {
  const result = await pool.query<{ total: number }>(
    `SELECT count(*)::int AS total FROM "${table}"`,
  );
  return Number(result.rows[0]?.total ?? 0);
}

async function checkRedis(): Promise<SystemStatus["redis"]> {
  const started = Date.now();
  try {
    if (redis.status === "wait") await redis.connect();
    const pong = await redis.ping();
    const latencyMs = Date.now() - started;
    const keys = await redis.dbsize();
    let memoryBytes = 0;
    try {
      const info = await redis.info("memory");
      const matched = /used_memory:(\d+)/.exec(info);
      if (matched) memoryBytes = Number(matched[1]);
    } catch {
      // 内存信息拿不到不影响连通性判断
    }
    return {
      ok: pong === "PONG",
      detail: `连通正常，延迟 ${latencyMs}ms`,
      latencyMs,
      keys,
      memoryBytes,
    };
  } catch (error) {
    return {
      ok: false,
      detail: errorText(error),
      latencyMs: Date.now() - started,
      keys: 0,
      memoryBytes: 0,
    };
  }
}

async function checkStorage(): Promise<SystemStatus["storage"]> {
  try {
    const settings = await getStorageSettings();
    const local = await localStorageUsage();
    const media = await mediaUsage();
    const connection = await testStorageConnection(settings);
    return {
      ok: connection.ok,
      detail: connection.message,
      driver: settings.driver,
      local,
      media,
      objectStorage: { ok: connection.ok, message: connection.message },
    };
  } catch (error) {
    return {
      ok: false,
      detail: errorText(error),
      driver: "unknown",
      local: { files: 0, bytes: 0 },
      media: { count: 0, bytes: 0 },
      objectStorage: { ok: false, message: errorText(error) },
    };
  }
}

async function checkLogs(): Promise<SystemStatus["logs"]> {
  try {
    const count = await countLogs();
    return { ok: true, detail: `共 ${count} 条日志`, count };
  } catch (error) {
    return { ok: false, detail: errorText(error), count: 0 };
  }
}

async function checkBackups(): Promise<SystemStatus["backups"]> {
  try {
    const files = await listBackups();
    const bytes = files.reduce((total, file) => total + file.size, 0);
    return {
      ok: true,
      detail: `${files.length} 份备份，占用 ${formatBytes(bytes)}`,
      count: files.length,
      bytes,
    };
  } catch (error) {
    return { ok: false, detail: errorText(error), count: 0, bytes: 0 };
  }
}

/** 汇总各项状态；单项失败不影响其它检查 */
export async function getSystemStatus(): Promise<SystemStatus> {
  const [app, database, redisStatus, storage, logs, backups] = await Promise.all([
    checkApp(),
    checkDatabase(),
    checkRedis(),
    checkStorage(),
    checkLogs(),
    checkBackups(),
  ]);

  return {
    checkedAt: new Date().toISOString(),
    app,
    database,
    redis: redisStatus,
    storage,
    logs,
    backups,
  };
}

/* -------------------------------------------------------------------------- */
/*                                 缓存清理                                    */
/* -------------------------------------------------------------------------- */

export type CacheScope = "site" | "dedupe" | "all";

export const CACHE_SCOPES: Record<CacheScope, { label: string; patterns: string[] }> = {
  site: { label: "站点缓存", patterns: ["cache:*"] },
  // view/login/message/link/ai 来自去重与业务锁，rl: 来自 lib/rate-limit.ts
  dedupe: {
    label: "去重与限流",
    patterns: ["view:*", "login:*", "message:*", "link:*", "ai:*", "rl:*"],
  },
  all: { label: "全部缓存（保留登录会话）", patterns: ["*"] },
};

/** 登录会话的键，任何清理都不能碰 */
const SESSION_PREFIX = "session:";

export interface CacheClearResult {
  scope: CacheScope;
  deleted: number;
  scanned: number;
}

/**
 * 按范围清理 Redis 键。
 * 用 SCAN 逐批扫描，绝不使用 FLUSHALL，也绝不删除 session:*（否则所有人会被踢下线）。
 */
export async function clearCache(scope: CacheScope): Promise<CacheClearResult> {
  const config = CACHE_SCOPES[scope];
  if (!config) throw new ApiError("缓存清理范围不合法", 400);

  if (redis.status === "wait") await redis.connect();

  const targets = new Set<string>();
  let scanned = 0;

  for (const pattern of config.patterns) {
    let cursor = "0";
    do {
      const [next, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", 200);
      cursor = next;
      for (const key of keys) {
        scanned += 1;
        if (key.startsWith(SESSION_PREFIX)) continue;
        targets.add(key);
      }
    } while (cursor !== "0");
  }

  const keys = [...targets];
  let deleted = 0;
  for (let index = 0; index < keys.length; index += 500) {
    const batch = keys.slice(index, index + 500);
    deleted += await redis.del(...batch);
  }

  return { scope, deleted, scanned };
}

/* -------------------------------------------------------------------------- */
/*                                   日志                                      */
/* -------------------------------------------------------------------------- */

export type OpsLogFilter = LogFilter;

/** 日志列表：复用共享的日志服务（关键字同时匹配消息与详情） */
export const listOpsLogs = listLogs;

/* -------------------------------------------------------------------------- */
/*                                 备份与恢复                                  */
/* -------------------------------------------------------------------------- */

export interface BackupFile {
  name: string;
  size: number;
  createdAt: string;
}

export interface BackupSnapshot {
  version: 1;
  createdAt: string;
  tables: Record<string, Record<string, unknown>[]>;
}

const BACKUP_NAME_PATTERN = /^backup-[A-Za-z0-9_-]+\.json$/;

export function backupDir(): string {
  return path.resolve(env.BACKUP_DIR);
}

/** 只允许 backup-xxx.json，且必须落在备份目录内 */
export function assertBackupName(name: string): string {
  if (!BACKUP_NAME_PATTERN.test(name) || name.includes("..")) {
    throw new ApiError("备份文件名不合法", 400);
  }
  const target = path.resolve(backupDir(), name);
  const root = backupDir();
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new ApiError("备份文件名不合法", 400);
  }
  return name;
}

function formatStamp(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}${get("month")}${get("day")}-${get("hour")}${get("minute")}${get("second")}`;
}

function todayStamp(): string {
  return formatStamp(new Date()).slice(0, 8);
}

async function exportTables(): Promise<Record<string, Record<string, unknown>[]>> {
  const [users, categories, posts, tags, postTags, moments, messages, links, siteSettings, media] =
    await Promise.all([
      db.select().from(schema.users).orderBy(asc(schema.users.id)),
      db.select().from(schema.categories).orderBy(asc(schema.categories.id)),
      db.select().from(schema.posts).orderBy(asc(schema.posts.id)),
      db.select().from(schema.tags).orderBy(asc(schema.tags.id)),
      db
        .select()
        .from(schema.postTags)
        .orderBy(asc(schema.postTags.postId), asc(schema.postTags.tagId)),
      db.select().from(schema.moments).orderBy(asc(schema.moments.id)),
      // 留言按 id 排序：回复一定晚于父留言创建，恢复时父行先于子行插入
      db.select().from(schema.messages).orderBy(asc(schema.messages.id)),
      db.select().from(schema.links).orderBy(asc(schema.links.id)),
      db.select().from(schema.siteSettings).orderBy(asc(schema.siteSettings.key)),
      db.select().from(schema.media).orderBy(asc(schema.media.id)),
    ]);

  return {
    users: users as unknown as Record<string, unknown>[],
    categories: categories as unknown as Record<string, unknown>[],
    posts: posts as unknown as Record<string, unknown>[],
    tags: tags as unknown as Record<string, unknown>[],
    post_tags: postTags as unknown as Record<string, unknown>[],
    moments: moments as unknown as Record<string, unknown>[],
    messages: messages as unknown as Record<string, unknown>[],
    links: links as unknown as Record<string, unknown>[],
    site_settings: siteSettings as unknown as Record<string, unknown>[],
    media: media as unknown as Record<string, unknown>[],
  };
}

/** 创建一份备份：所有表（不含日志）的 JSON 快照 */
export async function createBackup(): Promise<{
  name: string;
  size: number;
  createdAt: string;
  tables: Record<string, number>;
}> {
  const dir = backupDir();
  await mkdir(dir, { recursive: true });

  const createdAt = new Date();
  const name = `backup-${formatStamp(createdAt)}.json`;
  const tables = await exportTables();
  const counts: Record<string, number> = {};
  for (const table of BACKUP_TABLES) counts[table] = tables[table]?.length ?? 0;

  const snapshot: BackupSnapshot = {
    version: 1,
    createdAt: createdAt.toISOString(),
    tables,
  };

  const content = JSON.stringify(snapshot, null, 2);
  await writeFile(path.join(dir, name), content, "utf-8");

  await writeLog("info", "backup", `已创建备份 ${name}`, {
    name,
    size: Buffer.byteLength(content),
    tables: counts,
  });

  return { name, size: Buffer.byteLength(content), createdAt: createdAt.toISOString(), tables: counts };
}

/** 列出备份目录里的备份文件（按名称倒序，最新在前） */
export async function listBackups(): Promise<BackupFile[]> {
  const dir = backupDir();
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return [];
  }

  const files: BackupFile[] = [];
  for (const entry of entries) {
    if (!BACKUP_NAME_PATTERN.test(entry)) continue;
    try {
      const info = await stat(path.join(dir, entry));
      if (!info.isFile()) continue;
      files.push({ name: entry, size: info.size, createdAt: info.mtime.toISOString() });
    } catch {
      // 文件刚好被删掉，跳过
    }
  }

  files.sort((a, b) => b.name.localeCompare(a.name));
  return files;
}

/** 今天是否已经备份过（按文件名里的时间戳判断） */
export async function hasBackupToday(): Promise<boolean> {
  const today = todayStamp();
  const files = await listBackups();
  return files.some((file) => file.name.slice("backup-".length, "backup-".length + 8) === today);
}

/** 读取并解析备份文件 */
export async function readBackup(name: string): Promise<BackupSnapshot> {
  const safeName = assertBackupName(name);
  const file = path.join(backupDir(), safeName);
  let content: string;
  try {
    content = await readFile(file, "utf-8");
  } catch {
    throw new ApiError("备份文件不存在", 404);
  }
  try {
    return JSON.parse(content) as BackupSnapshot;
  } catch {
    throw new ApiError("备份文件不是合法的 JSON", 400);
  }
}

/** 删除备份文件 */
export async function deleteBackup(name: string): Promise<void> {
  const safeName = assertBackupName(name);
  try {
    await rm(path.join(backupDir(), safeName), { force: false });
  } catch {
    throw new ApiError("备份文件不存在", 404);
  }
}

/** 只保留最近 keep 份备份，返回被删除的文件名 */
export async function pruneBackups(keep: number): Promise<string[]> {
  const files = await listBackups();
  const obsolete = files.slice(Math.max(1, keep));
  const removed: string[] = [];
  for (const file of obsolete) {
    try {
      await rm(path.join(backupDir(), file.name), { force: true });
      removed.push(file.name);
    } catch {
      // 删除失败不影响其它文件
    }
  }
  return removed;
}

function toSnake(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
}

async function insertRows(
  client: PoolClient,
  table: BackupTable,
  rows: Record<string, unknown>[],
): Promise<void> {
  if (rows.length === 0) return;
  const columns = TABLE_COLUMNS[table];
  const columnList = columns.map((column) => `"${toSnake(column)}"`).join(", ");
  const jsonColumns = new Set(JSON_COLUMNS[table] ?? []);

  // 分批插入，避免单条语句的参数超过 PostgreSQL 的上限
  const batchSize = 500;
  for (let index = 0; index < rows.length; index += batchSize) {
    const batch = rows.slice(index, index + batchSize);
    const values: unknown[] = [];
    for (const row of batch) {
      for (const column of columns) {
        const value = row[column];
        if (jsonColumns.has(column)) {
          values.push(value === null || value === undefined ? null : JSON.stringify(value));
        } else {
          values.push(value ?? null);
        }
      }
    }
    // 占位符要按行连续编号，否则 pg 会认为参数数量对不上
    const valuesList = batch
      .map((_, rowIndex) => {
        const offset = rowIndex * columns.length;
        const placeholders = columns
          .map((__, columnIndex) => `$${offset + columnIndex + 1}`)
          .join(", ");
        return `(${placeholders})`;
      })
      .join(", ");
    const text = `INSERT INTO "${table}" (${columnList}) VALUES ${valuesList}`;
    await client.query(text, values);
  }
}

/**
 * 用快照覆盖数据库：先按外键倒序清空，再按外键正序写回，并重置自增序列。
 * 全程在一个事务里，任何一步失败都会整体回滚。
 */
async function restoreTables(
  tables: Record<string, Record<string, unknown>[]>,
): Promise<Record<string, number>> {
  const missing = BACKUP_TABLES.filter((table) => !Array.isArray(tables[table]));
  if (missing.length > 0) {
    throw new ApiError(`备份缺少数据表：${missing.join("、")}`, 400);
  }
  // 没有管理员账号的快照会把后台锁死（恢复接口本身需要登录），直接拒绝
  if (tables.users.length === 0) {
    throw new ApiError("快照里没有管理员账号，拒绝恢复", 400);
  }

  const client = await pool.connect();
  const restored: Record<string, number> = {};
  try {
    await client.query("BEGIN");

    for (const table of [...BACKUP_TABLES].reverse()) {
      await client.query(`DELETE FROM "${table}"`);
    }

    for (const table of BACKUP_TABLES) {
      const rows = tables[table] ?? [];
      await insertRows(client, table, rows);
      restored[table] = rows.length;
    }

    for (const table of SERIAL_TABLES) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 0) + 1, false)`,
      );
    }

    await client.query("COMMIT");
    return restored;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // 回滚失败时保留原始错误
    }
    throw error;
  } finally {
    client.release();
  }
}

/** 恢复一份快照（上传的 JSON 或已有备份文件） */
export async function restoreBackup(
  snapshot: BackupSnapshot,
  source: string,
): Promise<{ tables: Record<string, number> }> {
  const restored = await restoreTables(snapshot.tables);

  // 恢复后站点缓存可能过期，清掉 cache:*
  try {
    await clearCache("site");
  } catch (error) {
    console.warn("[ops] 恢复后清理缓存失败", error);
  }

  await writeLog("warn", "backup", `已从 ${source} 恢复数据`, { source, tables: restored });

  return { tables: restored };
}
