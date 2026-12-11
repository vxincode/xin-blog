import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getNextRunAt } from "@/server/services/scheduler";
import { getOpsSettings, updateOpsSettings } from "@/server/services/ops";
import { opsSettingsSchema } from "@/server/validators/ops";

/** 运维设置：自动备份、备份保留与日志保留 */
export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const settings = await getOpsSettings();
    const nextRunAt = await getNextRunAt();
    return ok({ ...settings, nextRunAt: nextRunAt ? nextRunAt.toISOString() : null });
  });
}

export async function PUT(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const input = opsSettingsSchema.parse(await request.json());
    const saved = await updateOpsSettings(input);
    const nextRunAt = await getNextRunAt();
    return ok({ ...saved, nextRunAt: nextRunAt ? nextRunAt.toISOString() : null });
  });
}
