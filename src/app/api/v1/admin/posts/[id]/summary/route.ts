import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { generateAndSaveSummary } from "@/server/services/posts";

/** 手动重新生成 AI 摘要 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await context.params;
    const post = await generateAndSaveSummary(Number(id), { force: true });
    return ok({
      aiSummary: post.aiSummary,
      aiSummaryModel: post.aiSummaryModel,
      aiSummaryAt: post.aiSummaryAt,
    });
  });
}
