import { eq } from "drizzle-orm";
import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import { users, type User } from "@/server/db/schema";

export async function findUserByUsername(username: string): Promise<User | undefined> {
  return db.query.users.findFirst({ where: eq(users.username, username) });
}

export async function findUserById(id: number): Promise<User | undefined> {
  return db.query.users.findFirst({ where: eq(users.id, id) });
}

/** 首次初始化后台账号；已存在则不改动 */
export async function ensureAdmin(
  username: string,
  password: string,
  displayName = username,
): Promise<{ user: User; created: boolean }> {
  const existing = await findUserByUsername(username);
  if (existing) return { user: existing, created: false };

  const [row] = await db
    .insert(users)
    .values({
      username,
      passwordHash: await hashPassword(password),
      displayName,
      role: "admin",
    })
    .returning();
  return { user: row!, created: true };
}

export async function updatePassword(id: number, password: string): Promise<void> {
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(password), updatedAt: new Date() })
    .where(eq(users.id, id));
}

export async function updateDisplayName(id: number, displayName: string): Promise<User> {
  const [row] = await db
    .update(users)
    .set({ displayName, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
  return row!;
}
