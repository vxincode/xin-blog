import { cookies } from "next/headers";
import { getSession, revokeSession, SESSION_COOKIE } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";

export async function POST() {
  return handle(async () => {
    const session = await getSession();
    if (session) await revokeSession(session.jti);
    const jar = await cookies();
    jar.delete(SESSION_COOKIE);
    return ok({ success: true });
  });
}
