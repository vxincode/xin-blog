import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { ApiError, handle, ok } from "@/server/lib/response";
import { deletePost, getPostById, updatePost } from "@/server/services/posts";
import { parseOptionalDate, postSchema } from "@/server/validators";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    return ok(await getPostById(Number(id)));
  });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    const input = postSchema.partial().parse(await request.json());
    if (Object.keys(input).length === 0) throw new ApiError("没有需要更新的内容", 400);

    const post = await updatePost(Number(id), {
      ...input,
      publishedAt: parseOptionalDate(input.publishedAt),
    });
    return ok(post);
  });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    await deletePost(Number(id));
    return ok({ success: true });
  });
}
