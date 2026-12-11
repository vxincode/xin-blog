import { randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { ApiError } from "@/server/lib/response";
import { env, isProd } from "@/server/env";
import { redis } from "@/server/redis";

export const SESSION_COOKIE = "blog_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
/** 移动端「长期登录」的会话有效期：180 天。Web 后台的 Cookie 仍然是 7 天。 */
export const LONG_SESSION_TTL_SECONDS = 180 * 24 * 60 * 60;

const secret = new TextEncoder().encode(env.AUTH_SECRET);

export interface SessionUser {
  id: number;
  username: string;
  displayName: string;
  role: string;
  jti: string;
}

interface TokenPayload {
  username: string;
  displayName: string;
  role: string;
}

export async function createSession(
  user: {
    id: number;
    username: string;
    displayName: string;
    role: string;
  },
  ttlSeconds: number = SESSION_TTL_SECONDS,
): Promise<string> {
  const jti = randomUUID();
  const token = await new SignJWT({
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  } satisfies TokenPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(secret);

  try {
    if (redis.status === "wait") await redis.connect();
    await redis.set(`session:${jti}`, String(user.id), "EX", ttlSeconds);
  } catch {
    // Redis 不可用时退化为纯无状态令牌，退出登录将无法即时吊销
  }
  return token;
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub || !payload.jti) return null;
    try {
      if (redis.status === "wait") await redis.connect();
      const exists = await redis.exists(`session:${payload.jti}`);
      if (!exists) return null;
    } catch {
      // Redis 不可用时只校验签名
    }
    return {
      id: Number(payload.sub),
      username: String(payload.username ?? ""),
      displayName: String(payload.displayName ?? ""),
      role: String(payload.role ?? "admin"),
      jti: payload.jti,
    };
  } catch {
    return null;
  }
}

export async function revokeSession(jti: string): Promise<void> {
  try {
    if (redis.status === "wait") await redis.connect();
    await redis.del(`session:${jti}`);
  } catch {
    // 忽略
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProd,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

/** 服务端组件 / 页面里读取当前登录用户 */
export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/** API 路由鉴权：支持 Bearer Token（安卓端）和 Cookie（Web 后台） */
export async function requireAdmin(request: Request): Promise<SessionUser> {
  const authorization = request.headers.get("authorization");
  let token: string | undefined;
  if (authorization?.startsWith("Bearer ")) {
    token = authorization.slice(7).trim();
  } else {
    const jar = await cookies();
    token = jar.get(SESSION_COOKIE)?.value;
  }
  if (!token) throw new ApiError("请先登录", 401);
  const session = await verifySessionToken(token);
  if (!session) throw new ApiError("登录已失效，请重新登录", 401);
  return session;
}
