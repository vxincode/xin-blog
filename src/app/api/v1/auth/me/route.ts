import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";

export async function GET(request: NextRequest) {
  return handle(async () => {
    const session = await requireAdmin(request);
    return ok({
      user: {
        id: session.id,
        username: session.username,
        displayName: session.displayName,
        role: session.role,
      },
    });
  });
}
