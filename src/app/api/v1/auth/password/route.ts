import { type NextRequest } from "next/server";
import { verifyPassword } from "@/server/auth/password";
import { requireAdmin } from "@/server/auth/session";
import { ApiError, handle, ok } from "@/server/lib/response";
import { findUserById, updatePassword } from "@/server/services/users";
import { passwordSchema } from "@/server/validators";

/** 修改后台密码 */
export async function PUT(request: NextRequest) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const { currentPassword, newPassword } = passwordSchema.parse(await request.json());

    const user = await findUserById(session.id);
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new ApiError("当前密码不正确", 400);
    }

    await updatePassword(user.id, newPassword);
    return ok({ success: true });
  });
}
