import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { deleteLink, updateLink } from "@/server/services/links";
import { linkSchema } from "@/server/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    const input = linkSchema.partial().parse(await request.json());
    return ok(await updateLink(Number(id), input));
  });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    await deleteLink(Number(id));
    return ok({ success: true });
  });
}
