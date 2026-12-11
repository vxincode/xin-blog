import { NextResponse } from "next/server";
import { pool } from "@/server/db";
import { handle } from "@/server/lib/response";
import { redis } from "@/server/redis";

/**
 * 公开的健康探针：应用、数据库、Redis 三项。
 *
 * 始终返回 200，具体状态在 data.status 里（ok / degraded），
 * 方便监控端与安卓端直接读取各项延迟与失败原因。
 */
interface ProbeCheck {
  ok: boolean;
  latencyMs: number;
  detail: string;
}

async function probe(run: () => Promise<unknown>): Promise<ProbeCheck> {
  const started = Date.now();
  try {
    await run();
    return { ok: true, latencyMs: Date.now() - started, detail: "正常" };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function GET() {
  return handle(async () => {
    const [database, redisCheck] = await Promise.all([
      probe(() => pool.query("SELECT 1")),
      probe(async () => {
        if (redis.status === "wait") await redis.connect();
        await redis.ping();
      }),
    ]);

    const app: ProbeCheck = {
      ok: true,
      latencyMs: 0,
      detail: `已运行 ${Math.floor(process.uptime())} 秒`,
    };
    const status = database.ok && redisCheck.ok ? "ok" : "degraded";

    return NextResponse.json(
      {
        code: 0,
        message: "ok",
        data: {
          status,
          checkedAt: new Date().toISOString(),
          checks: { app, database, redis: redisCheck },
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
