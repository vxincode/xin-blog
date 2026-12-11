import { cookies } from "next/headers";
import { type NextRequest } from "next/server";
import { verifyPassword } from "@/server/auth/password";
import {
  createSession,
  LONG_SESSION_TTL_SECONDS,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  sessionCookieOptions,
} from "@/server/auth/session";
import { getClientIp, hashIp } from "@/server/lib/ip";
import { rateLimit } from "@/server/lib/rate-limit";
import { ApiError, handle, ok } from "@/server/lib/response";
import { writeLog } from "@/server/services/logs";
import { findUserByUsername } from "@/server/services/users";
import { loginSchema } from "@/server/validators";

/** 登录：Web 后台使用 Cookie，安卓端使用返回的 token */
export async function POST(request: NextRequest) {
  return handle(async () => {
    const ip = getClientIp(request);
    const limit = await rateLimit(`login:${hashIp(ip)}`, 10, 300);
    if (!limit.ok) {
      throw new ApiError(`登录尝试过多，请 ${limit.retryAfter} 秒后再试`, 429);
    }

    const { username, password, rememberMe } = loginSchema.parse(await request.json());
    const user = await findUserByUsername(username);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await writeLog("warn", "access", `登录失败：${username}`, { username, ip: hashIp(ip) });
      throw new ApiError("用户名或密码错误", 401);
    }

    // 安卓端带 rememberMe：签发 180 天的令牌；Web 后台的 Cookie 仍是 7 天
    const ttlSeconds = rememberMe ? LONG_SESSION_TTL_SECONDS : SESSION_TTL_SECONDS;
    const token = await createSession(user, ttlSeconds);
    const jar = await cookies();
    jar.set(SESSION_COOKIE, token, sessionCookieOptions());

    await writeLog("info", "access", `登录成功：${username}`, { username, ip: hashIp(ip) });

    return ok({
      token,
      expiresIn: ttlSeconds,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      },
    });
  });
}
