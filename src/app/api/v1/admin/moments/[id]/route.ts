import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { deleteMoment, updateMoment } from "@/server/services/moments";
import { parseOptionalDate, momentSchema } from "@/server/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    const input = momentSchema.partial().parse(await request.json());
    const createdAt = parseOptionalDate(input.createdAt);
    return ok(await updateMoment(Number(id), { ...input, createdAt: createdAt ?? undefined }));
  });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    await deleteMoment(Number(id));
    return ok({ success: true });
  });
}
