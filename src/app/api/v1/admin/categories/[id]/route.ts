import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { deleteCategory, updateCategory } from "@/server/services/categories";
import { categorySchema } from "@/server/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    const input = categorySchema.partial().parse(await request.json());
    return ok(await updateCategory(Number(id), input));
  });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    await deleteCategory(Number(id));
    return ok({ success: true });
  });
}
