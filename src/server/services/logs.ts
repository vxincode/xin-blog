import { and, count, desc, eq, ilike, lt, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db";
import { logs, type LogEntry } from "@/server/db/schema";

export type LogLevel = "info" | "warn" | "error";
export type LogCategory = "ops" | "backup" | "mail" | "storage" | "access";

export interface LogFilter {
  page?: number;
  pageSize?: number;
  category?: string;
  level?: string;
  q?: string;
}

/**
 * 写一条运维日志。
 * 记录失败不能影响业务流程，所以这里吞掉异常，只在控制台留痕。
 */
export async function writeLog(
  level: LogLevel,
  category: LogCategory,
  message: string,
  detail: Record<string, unknown> = {},
): Promise<void> {
  try {
    await db.insert(logs).values({ level, category, message, detail, createdAt: new Date() });
  } catch (error) {
    console.warn("[logs] 写入失败", error);
  }
}

export async function listLogs(filter: LogFilter = {}): Promise<{ items: LogEntry[]; total: number }> {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filter.pageSize ?? 20));

  const conditions: SQL[] = [];
  if (filter.category && filter.category !== "all") conditions.push(eq(logs.category, filter.category));
  if (filter.level && filter.level !== "all") conditions.push(eq(logs.level, filter.level as LogLevel));
  if (filter.q?.trim()) {
    const keyword = `%${filter.q.trim()}%`;
    // detail 是 jsonb 列，要先转成文本才能做模糊匹配
    const match = or(ilike(logs.message, keyword), sql`${logs.detail}::text ilike ${keyword}`);
    if (match) conditions.push(match);
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(logs).where(where);
  const items = await db
    .select()
    .from(logs)
    .where(where)
    .orderBy(desc(logs.createdAt), desc(logs.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { items, total };
}

/** 清理日志：传天数则只删该天数之前的，不传则清空。返回删除条数 */
export async function clearLogs(olderThanDays?: number): Promise<number> {
  const where =
    olderThanDays && olderThanDays > 0
      ? lt(logs.createdAt, new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000))
      : undefined;
  const deleted = await db.delete(logs).where(where).returning({ id: logs.id });
  return deleted.length;
}

export async function countLogs(): Promise<number> {
  const [{ total }] = await db.select({ total: count() }).from(logs);
  return total;
}
