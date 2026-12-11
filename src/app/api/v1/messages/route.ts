import { MESSAGES_PAGE_SIZE } from "@/config/site";
import { type NextRequest } from "next/server";
import { getClientIp, hashIp } from "@/server/lib/ip";
import { rateLimit } from "@/server/lib/rate-limit";
import { ApiError, handle, ok, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { createMessage, listMessages } from "@/server/services/messages";
import { messageSchema } from "@/server/validators";

/** 留言列表：?postId=文章ID（不传则为留言板）&page=&pageSize= */
export async function GET(request: NextRequest) {
  return handle(async () => {
    const params = request.nextUrl.searchParams;
    const { page, pageSize } = parsePagination(params, MESSAGES_PAGE_SIZE);
    const postId = params.get("postId");

    const { items, total } = await listMessages({
      postId: postId ? Number(postId) : null,
      status: "approved",
      page,
      pageSize,
    });

    return paginated(items, toPagination(page, pageSize, total));
  });
}

/** 提交留言或评论 */
export async function POST(request: NextRequest) {
  return handle(async () => {
    const ip = getClientIp(request);
    const limit = await rateLimit(`message:${hashIp(ip)}`, 5, 300);
    if (!limit.ok) {
      throw new ApiError(`留言太频繁了，请 ${limit.retryAfter} 秒后再试`, 429);
    }

    const input = messageSchema.parse(await request.json());
    const message = await createMessage({ ...input, ipHash: hashIp(ip) });
    return ok(
      {
        message,
        pending: message.status === "pending",
      },
      201,
    );
  });
}
