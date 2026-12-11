import { z } from "zod";
import { ApiError } from "@/server/lib/response";

/** 允许数字或数字字符串（例如表单里的下拉框），统一转成数字 */
const id = z
  .union([z.number().int().positive(), z.string().regex(/^\d+$/), z.null()])
  .transform((value) => (value === null ? null : Number(value)));

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value === "" || /^https?:\/\//i.test(value), "请填写 http(s) 开头的地址");

/** 图片地址：http(s) 绝对地址，或以 / 开头的站内路径（本地上传、对象存储代理都会返回这种地址） */
const optionalImageUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (value) => value === "" || /^https?:\/\//i.test(value) || value.startsWith("/"),
    "请填写 http(s) 开头的地址或站内路径",
  );

const optionalText = (max: number) => z.string().trim().max(max).optional();

export const postSchema = z.object({
  title: z.string().trim().min(1, "请填写标题").max(200),
  slug: optionalText(120),
  excerpt: optionalText(500),
  content: z.string().default(""),
  cover: optionalImageUrl.optional(),
  categoryId: id.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  status: z.enum(["draft", "published"]).optional(),
  pinned: z.boolean().optional(),
  publishedAt: z.union([z.string(), z.null()]).optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "请填写分类名称").max(40),
  slug: optionalText(60),
  description: optionalText(200),
  sortOrder: z.number().int().min(-9999).max(9999).optional(),
});

export const momentSchema = z.object({
  content: z.string().trim().min(1, "请填写内容").max(2000),
  images: z.array(optionalImageUrl).max(9).optional(),
  location: optionalText(60),
  mood: optionalText(20),
  pinned: z.boolean().optional(),
  createdAt: z.string().optional(),
});

export const messageSchema = z.object({
  postId: id.optional(),
  parentId: id.optional(),
  nickname: z.string().trim().min(1, "请填写昵称").max(40),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "邮箱格式不正确")
    .optional(),
  website: optionalUrl.optional(),
  content: z.string().trim().min(1, "请填写内容").max(1000),
});

export const messageStatusSchema = z.object({
  status: z.enum(["pending", "approved", "spam"]),
});

export const replySchema = z.object({
  content: z.string().trim().min(1, "请填写回复内容").max(1000),
});

export const linkSchema = z.object({
  name: z.string().trim().min(1, "请填写名称").max(40),
  url: z
    .string()
    .trim()
    .min(1, "请填写网址")
    .max(200)
    .refine((value) => /^https?:\/\//i.test(value), "网址需要以 http:// 或 https:// 开头"),
  avatar: optionalImageUrl.optional(),
  description: optionalText(120),
  category: optionalText(20),
  sortOrder: z.number().int().min(-9999).max(9999).optional(),
  status: z.enum(["pending", "approved", "rejected"]).optional(),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "请填写用户名").max(60),
  password: z.string().min(1, "请填写密码").max(200),
  /** 移动端请求长期会话（180 天）；Web 后台不传，仍是 7 天 */
  rememberMe: z.boolean().optional(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "请填写当前密码"),
  newPassword: z.string().min(8, "新密码至少 8 位").max(200),
});

const profileLinkSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: z.string().trim().max(300),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  brand: z.string().trim().min(1).max(8).optional(),
  tagline: optionalText(80),
  description: optionalText(200),
  bio: optionalText(200),
  avatar: optionalImageUrl.optional(),
  location: optionalText(60),
  email: z.string().trim().max(120).optional(),
  socials: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(20),
        href: z.string().trim().min(1).max(300),
        icon: z.enum(["github", "twitter", "mail", "rss", "link", "bilibili", "xiaohongshu"]),
      }),
    )
    .max(8)
    .optional(),
  blogHeading: optionalText(120),
  guestbookIntro: optionalText(200),
  linksIntro: optionalText(200),
  linksApplyHint: optionalText(200),
  commentModeration: z.boolean().optional(),
  icp: optionalText(80),
  // 首页各区块
  intro: z.array(z.string().trim().max(1000)).max(20).optional(),
  stack: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(40),
        items: z.array(z.string().trim().min(1).max(40)).max(20),
      }),
    )
    .max(20)
    .optional(),
  education: z
    .array(
      z.object({
        school: z.string().trim().min(1).max(80),
        from: z.string().trim().max(20),
        to: z.string().trim().max(20),
        degree: z.string().trim().max(40),
        field: z.string().trim().max(80),
        bullets: z.array(z.string().trim().max(300)).max(20),
      }),
    )
    .max(10)
    .optional(),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        description: z.string().trim().max(300),
        detail: z.array(z.string().trim().max(2000)).max(20),
        links: z.array(profileLinkSchema).max(10),
        tags: z.array(z.string().trim().min(1).max(40)).max(20),
        url: optionalUrl,
        metric: z
          .object({
            icon: z.enum(["star", "download"]),
            value: z.string().trim().max(20),
            label: z.string().trim().max(60),
          })
          .nullable(),
      }),
    )
    .max(20)
    .optional(),
  githubUsername: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9-]*$/, "GitHub 用户名只能包含字母、数字和连字符")
    .optional(),
  sourceCode: optionalUrl.optional(),
  license: optionalText(60),
  inspiredBy: z.array(profileLinkSchema).max(16).optional(),
});

/** 解析可选的日期字符串，非法格式直接报错 */
export function parseOptionalDate(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ApiError("日期格式不正确", 400);
  return date;
}
