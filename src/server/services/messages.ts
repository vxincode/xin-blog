import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import { messages, type Message } from "@/server/db/schema";
import { ApiError } from "@/server/lib/response";
import { notifyAdminNewMessage } from "./notifications";
import { getProfile } from "./settings";

/** 对外暴露的留言结构：不包含 IP 哈希；邮箱只在后台接口返回 */
export interface PublicMessage {
  id: number;
  postId: number | null;
  parentId: number | null;
  nickname: string;
  email?: string;
  website: string;
  avatar: string;
  content: string;
  isAdmin: boolean;
  status: "pending" | "approved" | "spam";
  createdAt: Date;
}

export interface MessageNode extends PublicMessage {
  replies: PublicMessage[];
}

export interface CreateMessageInput {
  postId?: number | null;
  parentId?: number | null;
  nickname: string;
  email?: string;
  website?: string;
  content: string;
  ipHash?: string;
  isAdmin?: boolean;
  status?: "pending" | "approved";
  createdAt?: Date;
}

export interface ListMessagesParams {
  /** null 表示留言板；数字表示某篇文章的评论 */
  postId?: number | null;
  /** 为 true 时不区分留言板与文章，后台使用 */
  all?: boolean;
  status?: "approved" | "pending" | "spam" | "all";
  page?: number;
  pageSize?: number;
  /** 后台列表需要显示留言者的邮箱 */
  includeEmail?: boolean;
}

function toPublic(message: Message, includeEmail = false): PublicMessage {
  return {
    id: message.id,
    postId: message.postId,
    parentId: message.parentId,
    nickname: message.nickname,
    ...(includeEmail ? { email: message.email } : {}),
    website: message.website,
    avatar: message.avatar,
    content: message.content,
    isAdmin: message.isAdmin,
    status: message.status,
    createdAt: message.createdAt,
  };
}

export async function listMessages(params: ListMessagesParams = {}) {
  const {
    postId = null,
    all = false,
    status = "approved",
    page = 1,
    pageSize = 20,
    includeEmail = false,
  } = params;

  const conditions = [];
  if (!all) conditions.push(postId === null ? isNull(messages.postId) : eq(messages.postId, postId));
  if (status !== "all") conditions.push(eq(messages.status, status));
  // 只取顶层留言，回复单独挂在各自的顶层留言下面
  conditions.push(isNull(messages.parentId));
  const where = and(...conditions);

  const [{ total }] = await db.select({ total: count() }).from(messages).where(where);

  const roots = await db
    .select()
    .from(messages)
    .where(where)
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const rootIds = roots.map((message) => message.id);
  const replies =
    rootIds.length === 0
      ? []
      : await db
          .select()
          .from(messages)
          .where(
            and(
              inArray(messages.parentId, rootIds),
              status === "all" ? undefined : eq(messages.status, status),
            ),
          )
          .orderBy(asc(messages.createdAt), asc(messages.id));

  const items: MessageNode[] = roots.map((root) => ({
    ...toPublic(root, includeEmail),
    replies: replies
      .filter((reply) => reply.parentId === root.id)
      .map((reply) => toPublic(reply, includeEmail)),
  }));

  return { items, total, page, pageSize };
}

export async function getMessage(id: number): Promise<Message> {
  const [row] = await db.select().from(messages).where(eq(messages.id, id)).limit(1);
  if (!row) throw new ApiError("留言不存在", 404);
  return row;
}

export async function createMessage(input: CreateMessageInput): Promise<PublicMessage> {
  const nickname = input.nickname.trim();
  const content = input.content.trim();
  if (!nickname) throw new ApiError("请填写昵称", 400);
  if (!content) throw new ApiError("请填写内容", 400);

  const postId = input.postId ?? null;
  if (input.parentId) {
    const parent = await getMessage(input.parentId);
    if (parent.postId !== postId) throw new ApiError("回复的留言不存在", 400);
  }

  let status = input.status;
  if (!status) {
    const profile = await getProfile();
    status = profile.commentModeration && !input.isAdmin ? "pending" : "approved";
  }

  const [row] = await db
    .insert(messages)
    .values({
      postId,
      parentId: input.parentId ?? null,
      nickname,
      email: input.email?.trim() ?? "",
      website: input.website?.trim() ?? "",
      content,
      ipHash: input.ipHash ?? "",
      isAdmin: input.isAdmin ?? false,
      status,
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    })
    .returning();

  // 访客留言/评论：给管理员发通知（需要审核时也通知）。不阻塞主流程。
  if (!input.isAdmin) {
    void notifyAdminNewMessage({
      id: row!.id,
      postId,
      nickname,
      content,
      status,
    }).catch(() => {});
  }

  return toPublic(row!);
}

/** 管理员回复 */
export async function replyMessage(
  id: number,
  content: string,
  adminName: string,
): Promise<PublicMessage> {
  const parent = await getMessage(id);
  // 回复挂在顶层留言下，回复的回复也归到同一个顶层
  const rootId = parent.parentId ?? parent.id;
  return createMessage({
    postId: parent.postId,
    parentId: rootId,
    nickname: adminName,
    content,
    isAdmin: true,
    status: "approved",
  });
}

export async function updateMessageStatus(
  id: number,
  status: "pending" | "approved" | "spam",
): Promise<PublicMessage> {
  const [row] = await db.update(messages).set({ status }).where(eq(messages.id, id)).returning();
  if (!row) throw new ApiError("留言不存在", 404);
  return toPublic(row);
}

export async function deleteMessage(id: number): Promise<void> {
  const deleted = await db.delete(messages).where(eq(messages.id, id)).returning({ id: messages.id });
  if (deleted.length === 0) throw new ApiError("留言不存在", 404);
}
