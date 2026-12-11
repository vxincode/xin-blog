import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getDashboardStats } from "@/server/services/stats";

export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    return ok(await getDashboardStats());
  });
}
