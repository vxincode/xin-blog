import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getNextRunAt, runTask } from "@/server/services/scheduler";
import { opsTaskSchema } from "@/server/validators/ops";

/** 手动触发运维任务：backup / cleanup-logs / prune-backups */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const { task } = opsTaskSchema.parse(await request.json());
    const result = await runTask(task);
    const nextRunAt = await getNextRunAt();
    return ok({ ...result, nextRunAt: nextRunAt ? nextRunAt.toISOString() : null });
  });
}
