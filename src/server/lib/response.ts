import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** 统一响应格式：{ code, message, data }，安卓端与 Web 共用 */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ code: 0, message: "ok", data }, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ code: status, message, data: null }, { status });
}

export function paginated<T>(items: T[], pagination: Pagination) {
  return ok({ items, pagination });
}

export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.message, error.status);
    }
    if (error instanceof ZodError) {
      const first = error.issues[0];
      const field = first?.path?.length ? `${first.path.join(".")}: ` : "";
      return fail(`${field}${first?.message ?? "参数错误"}`, 400);
    }
    console.error("[api]", error);
    // 服务端异常留一条运维日志，方便在后台排查。
    // 不等待写入结果：数据库故障正是 5xx 最常见的成因，等它会让接口挂住。
    // 动态引入是为了避开与 db / env 的循环依赖（静态引入会让 ApiError 还没初始化）。
    void import("@/server/services/logs")
      .then(({ writeLog }) =>
        writeLog("error", "ops", "接口返回 500", {
          message: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack?.slice(0, 2000) : undefined,
        }),
      )
      .catch(() => undefined);
    return fail("服务器内部错误", 500);
  }
}

export function parsePagination(searchParams: URLSearchParams, defaultSize = 10, maxSize = 50) {
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.min(
    maxSize,
    Math.max(1, Number(searchParams.get("pageSize")) || defaultSize),
  );
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function toPagination(page: number, pageSize: number, total: number): Pagination {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}
