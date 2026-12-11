import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { listMessages } from "@/server/services/messages";

/** 后台留言列表：?status=all|pending|approved|spam&scope=all|guestbook|post&postId= */
export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const params = request.nextUrl.searchParams;
    const { page, pageSize } = parsePagination(params, 20, 100);
    const status = params.get("status");
    const scope = params.get("scope") ?? "guestbook";
    const postId = params.get("postId");

    const { items, total } = await listMessages({
      all: scope === "all",
      postId: scope === "post" && postId ? Number(postId) : null,
      status:
        status === "pending" || status === "approved" || status === "spam" ? status : "all",
      page,
      pageSize,
      includeEmail: true,
    });

    return paginated(items, toPagination(page, pageSize, total));
  });
}
