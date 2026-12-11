import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: "github" | "twitter" | "mail" | "rss" | "link" | "bilibili" | "xiaohongshu";
}

export interface ProfileLink {
  label: string;
  href: string;
}

export interface StackGroup {
  label: string;
  /** 技术名称，会在图标注册表里查找图标与官网 */
  items: string[];
}

export interface EducationItem {
  school: string;
  from: string;
  to: string;
  degree: string;
  field: string;
  bullets: string[];
}

export interface ProjectMetric {
  icon: "star" | "download";
  value: string;
  /** 无障碍说明，例如 GitHub stars */
  label: string;
}

export interface ProjectItem {
  name: string;
  description: string;
  /** 展开后的详细说明段落，支持 [文字](链接) */
  detail: string[];
  links: ProfileLink[];
  tags: string[];
  /** 「打开项目」链接，留空则不显示 */
  url: string;
  metric: ProjectMetric | null;
}

export interface SiteProfile {
  name: string;
  brand: string;
  tagline: string;
  description: string;
  bio: string;
  avatar: string;
  location: string;
  email: string;
  socials: SocialLink[];
  blogHeading: string;
  guestbookIntro: string;
  linksIntro: string;
  linksApplyHint: string;
  /** 留言是否需要人工审核 */
  commentModeration: boolean;
  icp: string;
  /** 首页 About 段落，支持 [文字](链接) */
  intro: string[];
  /** 首页 Stack 区块 */
  stack: StackGroup[];
  /** 首页 Education 区块，留空则不显示 */
  education: EducationItem[];
  /** 首页 Projects 区块，留空则不显示 */
  projects: ProjectItem[];
  /** GitHub 用户名：填写后首页热力图使用 GitHub 贡献数据，否则使用本站发文记录 */
  githubUsername: string;
  sourceCode: string;
  license: string;
  inspiredBy: ProfileLink[];
}

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull().default(""),
  role: text("role").notNull().default("admin"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    excerpt: text("excerpt").notNull().default(""),
    /** Markdown 原文 */
    content: text("content").notNull().default(""),
    /** 渲染后的 HTML（保存时生成，Web 与安卓端共用） */
    contentHtml: text("content_html").notNull().default(""),
    toc: jsonb("toc").$type<TocItem[]>().notNull().default([]),
    cover: text("cover").notNull().default(""),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    status: text("status").$type<"draft" | "published">().notNull().default("draft"),
    pinned: boolean("pinned").notNull().default(false),
    views: integer("views").notNull().default(0),
    wordCount: integer("word_count").notNull().default(0),
    readingTime: integer("reading_time").notNull().default(1),
    aiSummary: text("ai_summary").notNull().default(""),
    aiSummaryModel: text("ai_summary_model").notNull().default(""),
    aiSummaryAt: timestamp("ai_summary_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("posts_status_published_idx").on(table.status, table.publishedAt),
    index("posts_category_idx").on(table.categoryId),
  ],
);

export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
});

export const postTags = pgTable(
  "post_tags",
  {
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.postId, table.tagId] })],
);

export const moments = pgTable("moments", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  images: jsonb("images").$type<string[]>().notNull().default([]),
  location: text("location").notNull().default(""),
  mood: text("mood").notNull().default(""),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** 留言板（postId 为空）与文章评论共用一张表 */
export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id").references(() => posts.id, { onDelete: "cascade" }),
    parentId: integer("parent_id").references((): AnyPgColumn => messages.id, {
      onDelete: "cascade",
    }),
    nickname: text("nickname").notNull(),
    email: text("email").notNull().default(""),
    website: text("website").notNull().default(""),
    avatar: text("avatar").notNull().default(""),
    content: text("content").notNull(),
    isAdmin: boolean("is_admin").notNull().default(false),
    status: text("status").$type<"pending" | "approved" | "spam">().notNull().default("approved"),
    ipHash: text("ip_hash").notNull().default(""),
    createdAt: createdAt(),
  },
  (table) => [
    index("messages_post_idx").on(table.postId, table.status, table.createdAt),
    index("messages_parent_idx").on(table.parentId),
  ],
);

export const links = pgTable("links", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  avatar: text("avatar").notNull().default(""),
  description: text("description").notNull().default(""),
  category: text("category").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  createdAt: createdAt(),
});

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: updatedAt(),
});

/** 媒体库：记录每一次上传的文件，不管它存在本地磁盘还是对象存储 */
export const media = pgTable(
  "media",
  {
    id: serial("id").primaryKey(),
    /** 存储键，例如 2026-12/mxememhf-93f78645.jpg */
    key: text("key").notNull().unique(),
    /** 对外访问地址 */
    url: text("url").notNull(),
    /** 上传时的原始文件名 */
    name: text("name").notNull().default(""),
    mime: text("mime").notNull().default(""),
    size: integer("size").notNull().default(0),
    width: integer("width").notNull().default(0),
    height: integer("height").notNull().default(0),
    storage: text("storage").$type<"local" | "s3">().notNull().default("local"),
    /** 对象存储的桶与地址：上传时记录，之后改配置也能读对、删对对象 */
    bucket: text("bucket").notNull().default(""),
    endpoint: text("endpoint").notNull().default(""),
    createdAt: createdAt(),
  },
  (table) => [index("media_created_idx").on(table.createdAt)],
);

/** 运维日志：操作、备份、邮件发送、存储异常等 */
export const logs = pgTable(
  "logs",
  {
    id: serial("id").primaryKey(),
    level: text("level").$type<"info" | "warn" | "error">().notNull().default("info"),
    /** ops | backup | mail | storage | access */
    category: text("category").notNull().default("ops"),
    message: text("message").notNull(),
    detail: jsonb("detail").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (table) => [
    index("logs_category_created_idx").on(table.category, table.createdAt),
    index("logs_created_idx").on(table.createdAt),
  ],
);

export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Moment = typeof moments.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Link = typeof links.$inferSelect;
export type Media = typeof media.$inferSelect;
export type LogEntry = typeof logs.$inferSelect;
