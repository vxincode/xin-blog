import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { renderMarkdown } from "@/server/lib/markdown";
import { handle, ok } from "@/server/lib/response";
import { z } from "zod";

const schema = z.object({ content: z.string().max(200_000) });

/** Markdown 预览：与正式渲染使用同一条管线 */
export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const { content } = schema.parse(await request.json());
    const rendered = await renderMarkdown(content);
    return ok(rendered);
  });
}
