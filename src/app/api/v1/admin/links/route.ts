import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { createLink, listLinks } from "@/server/services/links";
import { linkSchema } from "@/server/validators";

export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const status = request.nextUrl.searchParams.get("status");
    const filter =
      status === "pending" || status === "approved" || status === "rejected" ? status : "all";
    return ok(await listLinks(filter));
  });
}

export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const input = linkSchema.parse(await request.json());
    return ok(await createLink({ ...input, status: input.status ?? "approved" }), 201);
  });
}
