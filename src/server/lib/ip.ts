import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** IP 只以哈希形式落库，用于限流与去重，不保存明文 */
export function hashIp(ip: string): string {
  return createHash("sha256").update(`blog:${ip}`).digest("hex").slice(0, 32);
}

function fromHeaders(get: (name: string) => string | null): string {
  // 部署在 Nginx / Caddy 等反向代理之后时，请确保它覆盖而不是透传这些请求头
  const forwarded = get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return get("x-real-ip") ?? "127.0.0.1";
}

export function getClientIp(request: Request): string {
  return fromHeaders((name) => request.headers.get(name));
}

export async function getClientIpFromHeaders(): Promise<string> {
  const store = await headers();
  return fromHeaders((name) => store.get(name));
}
