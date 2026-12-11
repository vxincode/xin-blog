import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { deleteMessage, updateMessageStatus } from "@/server/services/messages";
import { messageStatusSchema } from "@/server/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    const { status } = messageStatusSchema.parse(await request.json());
    return ok(await updateMessageStatus(Number(id), status));
  });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    await deleteMessage(Number(id));
    return ok({ success: true });
  });
}
