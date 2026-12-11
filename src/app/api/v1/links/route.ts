import { type NextRequest } from "next/server";
import { getClientIp, hashIp } from "@/server/lib/ip";
import { rateLimit } from "@/server/lib/rate-limit";
import { ApiError, handle, ok } from "@/server/lib/response";
import { applyLink, listLinks } from "@/server/services/links";
import { linkSchema } from "@/server/validators";

/** 已通过审核的友链 */
export async function GET() {
  return handle(async () => ok(await listLinks("approved")));
}

/** 申请友链，进入待审核 */
export async function POST(request: NextRequest) {
  return handle(async () => {
    const ip = getClientIp(request);
    const limit = await rateLimit(`link:${hashIp(ip)}`, 3, 3600);
    if (!limit.ok) {
      throw new ApiError(`提交太频繁了，请 ${Math.ceil(limit.retryAfter / 60)} 分钟后再试`, 429);
    }

    const input = linkSchema.parse(await request.json());
    const link = await applyLink(input);
    return ok({ id: link.id, status: link.status }, 201);
  });
}
