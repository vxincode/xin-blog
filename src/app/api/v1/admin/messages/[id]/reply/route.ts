import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getMessage, replyMessage } from "@/server/services/messages";
import { notifyVisitorOnReply } from "@/server/services/notifications";
import { replySchema } from "@/server/validators";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const { id } = await context.params;
    const { content } = replySchema.parse(await request.json());
    const target = await getMessage(Number(id));
    const reply = await replyMessage(Number(id), content, session.displayName || session.username);
    // 访客留了邮箱才通知。不阻塞主流程。
    void notifyVisitorOnReply(
      { id: target.id, postId: target.postId, nickname: target.nickname, email: target.email, content: target.content },
      content,
    ).catch(() => {});
    return ok(reply, 201);
  });
}
