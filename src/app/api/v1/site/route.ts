import { handle, ok } from "@/server/lib/response";
import { getProfile } from "@/server/services/settings";

/** 站点资料（名称、简介、社交链接等） */
export async function GET() {
  return handle(async () => ok(await getProfile()));
}
