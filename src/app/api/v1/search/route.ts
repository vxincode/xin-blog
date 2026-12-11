import { type NextRequest } from "next/server";
import { handle, ok } from "@/server/lib/response";
import { searchAll } from "@/server/services/search";

/** 全站搜索：?q=关键词 */
export async function GET(request: NextRequest) {
  return handle(async () => {
    const q = request.nextUrl.searchParams.get("q") ?? "";
    return ok(await searchAll(q));
  });
}
