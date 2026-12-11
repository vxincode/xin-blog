import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { getProfile, updateProfile } from "@/server/services/settings";
import { profileSchema } from "@/server/validators";

export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    return ok(await getProfile());
  });
}

export async function PUT(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const input = profileSchema.parse(await request.json());
    return ok(await updateProfile(input));
  });
}
