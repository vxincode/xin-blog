import { asc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { links, type Link } from "@/server/db/schema";
import { ApiError } from "@/server/lib/response";
import { notifyAdminLinkApplication } from "./notifications";

export interface LinkInput {
  name: string;
  url: string;
  avatar?: string;
  description?: string;
  category?: string;
  sortOrder?: number;
  status?: "pending" | "approved" | "rejected";
}

export async function listLinks(
  status: "approved" | "pending" | "rejected" | "all" = "approved",
): Promise<Link[]> {
  const query = db.select().from(links);
  if (status === "all") {
    return query.orderBy(asc(links.sortOrder), asc(links.id));
  }
  return query.where(eq(links.status, status)).orderBy(asc(links.sortOrder), asc(links.id));
}

/** 访客提交友链申请，进入待审核 */
export async function applyLink(input: LinkInput): Promise<Link> {
  const row = await createLink({ ...input, status: "pending" });
  // 给管理员发通知。不阻塞主流程。
  void notifyAdminLinkApplication({
    id: row.id,
    name: row.name,
    url: row.url,
    description: row.description,
  }).catch(() => {});
  return row;
}

export async function createLink(input: LinkInput): Promise<Link> {
  const name = input.name.trim();
  const url = input.url.trim();
  if (!name) throw new ApiError("请填写名称", 400);
  if (!/^https?:\/\//i.test(url)) throw new ApiError("网址需要以 http:// 或 https:// 开头", 400);

  const [row] = await db
    .insert(links)
    .values({
      name,
      url,
      avatar: input.avatar?.trim() ?? "",
      description: input.description?.trim() ?? "",
      category: input.category?.trim() ?? "",
      sortOrder: input.sortOrder ?? 0,
      status: input.status ?? "approved",
    })
    .returning();
  return row!;
}

export async function updateLink(id: number, input: Partial<LinkInput>): Promise<Link> {
  const patch: Partial<typeof links.$inferInsert> = {};
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) throw new ApiError("请填写名称", 400);
    patch.name = name;
  }
  if (input.url !== undefined) {
    const url = input.url.trim();
    if (!/^https?:\/\//i.test(url)) throw new ApiError("网址需要以 http:// 或 https:// 开头", 400);
    patch.url = url;
  }
  if (input.avatar !== undefined) patch.avatar = input.avatar.trim();
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.category !== undefined) patch.category = input.category.trim();
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;
  if (input.status !== undefined) patch.status = input.status;

  const [row] = await db.update(links).set(patch).where(eq(links.id, id)).returning();
  if (!row) throw new ApiError("友链不存在", 404);
  return row;
}

export async function deleteLink(id: number): Promise<void> {
  const deleted = await db.delete(links).where(eq(links.id, id)).returning({ id: links.id });
  if (deleted.length === 0) throw new ApiError("友链不存在", 404);
}
