import "dotenv/config";
import { count } from "drizzle-orm";
import { db, pool } from "../src/server/db";
import { links, messages, moments, posts } from "../src/server/db/schema";
import { env } from "../src/server/env";
import { redis } from "../src/server/redis";
import { createCategory, listCategories } from "../src/server/services/categories";
import { createLink } from "../src/server/services/links";
import { createMessage, replyMessage } from "../src/server/services/messages";
import { createMoment } from "../src/server/services/moments";
import { createPost, generateAndSaveSummary } from "../src/server/services/posts";
import { getProfile, updateProfile } from "../src/server/services/settings";
import { ensureAdmin } from "../src/server/services/users";

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

/** 关闭数据库与 Redis 连接后退出，否则进程会一直挂住 */
async function shutdown(code = 0): Promise<never> {
  try {
    await pool.end();
  } catch {
    // 忽略
  }
  try {
    if (redis.status === "wait") redis.disconnect();
    else await redis.quit();
  } catch {
    // 忽略
  }
  process.exit(code);
}

const SAMPLE_POSTS = [
  {
    title: "用 Next.js 搭一个前后端一体的博客",
    category: "前端",
    tags: ["Next.js", "React", "Tailwind CSS"],
    pinned: true,
    daysAgo: 1,
    content: `## 为什么选择 Next.js

一个博客系统同时需要三样东西：前台页面、后台管理，以及给安卓端用的接口。Next.js 的 App Router 可以把这三件事放在同一个仓库里：页面是服务端组件，直接读数据库；接口用 Route Handler 写，和页面共用同一套业务逻辑。

## 目录结构

\`\`\`text
src/
├── app/          # 页面与 API 路由
├── components/   # 界面组件
└── server/       # 数据库、缓存、业务逻辑
\`\`\`

## 几个关键决定

- **渲染**：文章在保存时把 Markdown 渲染成 HTML，Web 和安卓端共用同一份结果。
- **数据**：PostgreSQL 负责持久化，Redis 负责限流、去重和缓存。
- **接口**：所有接口统一返回 \`{ code, message, data }\`，方便安卓端统一处理。

> 好的架构不是一开始就想清楚的，而是把不必要的复杂度一层层去掉。
`,
  },
  {
    title: "PostgreSQL 与 Redis 在博客里的分工",
    category: "后端",
    tags: ["PostgreSQL", "Redis", "架构"],
    daysAgo: 3,
    content: `## 各管什么

| 能力 | PostgreSQL | Redis |
| --- | --- | --- |
| 文章、说说、留言 | 持久化 | |
| 浏览与点赞去重 | | 24 小时标记 |
| 留言与登录限流 | | 固定窗口计数 |
| 站点配置缓存 | | 1 小时 |

## 一个查询

\`\`\`sql
SELECT title, slug
FROM posts
WHERE status = 'published'
ORDER BY published_at DESC
LIMIT 10;
\`\`\`

## 为什么要拆开

数据库擅长"存得久、查得准"，缓存擅长"读得快、可以丢"。把两者混在一起，要么为了性能牺牲可靠性，要么为了可靠性牺牲性能。

Redis 不可用时，限流和去重会自动放行，站点仍然可以正常访问。
`,
  },
  {
    title: "给文章加一个 AI 摘要",
    category: "AI",
    tags: ["AI", "摘要", "OpenAI"],
    daysAgo: 8,
    content: `## 摘要怎么生成

发布文章后，服务端在后台调用 OpenAI 兼容的接口，把标题和正文交给模型，要求输出一段 100 到 160 字的中文摘要。

\`\`\`ts
const response = await fetch(\`\${baseUrl}/chat/completions\`, {
  method: "POST",
  headers: { Authorization: \`Bearer \${apiKey}\` },
  body: JSON.stringify({ model, messages }),
});
\`\`\`

## 没有配置 Key 时

如果 \`AI_API_KEY\` 为空，或者接口调用失败，会退回本地抽取式摘要：截取正文开头的一段文字，并在文章页标注来源。这样功能不会因为外部服务而不可用。

## 可以换模型吗

可以。\`AI_BASE_URL\`、\`AI_MODEL\`、\`AI_API_KEY\` 都在环境变量里，DeepSeek、通义千问、智谱、MiniMax 这类兼容 OpenAI 协议的服务都能直接用。
`,
  },
  {
    title: "周末去爬了一次山",
    category: "随笔",
    tags: ["生活"],
    daysAgo: 15,
    content: `周六早上六点半出发，山里的空气比城里冷很多。

爬到一半的时候开始下雨，躲在一块石头下面等了二十分钟。雨停之后云散开，整座城市在脚底下铺开，突然觉得这一周写的东西都值了。

下山后吃了一碗热腾腾的面。

下次带相机。
`,
  },
  {
    title: "Docker 部署清单",
    category: "后端",
    tags: ["Docker", "部署"],
    daysAgo: 40,
    content: `## 服务组成

\`\`\`yaml
services:
  app:      # Next.js（standalone 产物）
  postgres: # 数据库
  redis:    # 缓存
\`\`\`

## 上线前检查

1. \`AUTH_SECRET\` 换成随机值。
2. \`ADMIN_PASSWORD\` 换成强密码。
3. \`SITE_URL\` 填真实域名。
4. 上传目录挂载为持久化卷。
5. 数据库密码不要用默认值。

## 常用命令

\`\`\`bash
docker compose up -d --build
docker compose logs -f app
\`\`\`
`,
  },
];

async function main() {
  const password = env.ADMIN_PASSWORD;
  if (!password) {
    console.error("请先在 .env 中设置 ADMIN_PASSWORD");
    await shutdown(1);
    return;
  }

  const { user, created } = await ensureAdmin(env.ADMIN_USERNAME, password, "站长");
  console.log(created ? `已创建后台账号：${user.username}` : `后台账号已存在：${user.username}`);

  // 写入默认站点配置
  await updateProfile(await getProfile());

  // 生产环境可以只建账号，不写入示例内容
  if (process.env.SEED_SAMPLE === "false") {
    console.log("SEED_SAMPLE=false：已跳过示例数据");
    await shutdown();
  }

  const [{ value: postCount }] = await db.select({ value: count() }).from(posts);
  if (postCount > 0) {
    console.log("已有文章，跳过示例数据");
    await shutdown();
  }

  const existingCategories = await listCategories();
  const categoryMap = new Map(existingCategories.map((category) => [category.name, category.id]));
  for (const [index, name] of ["前端", "后端", "AI", "随笔"].entries()) {
    if (!categoryMap.has(name)) {
      const category = await createCategory({ name, sortOrder: index });
      categoryMap.set(name, category.id);
    }
  }

  const createdPosts = [];
  for (const sample of SAMPLE_POSTS) {
    const post = await createPost({
      title: sample.title,
      content: sample.content,
      categoryId: categoryMap.get(sample.category) ?? null,
      tags: sample.tags,
      status: "published",
      pinned: sample.pinned ?? false,
      publishedAt: daysAgo(sample.daysAgo),
    });
    createdPosts.push(post);
  }

  await createPost({
    title: "还没写完的一篇（草稿示例）",
    content: "这是一篇草稿，只在后台可见。可以在后台继续编辑并发布。",
    categoryId: categoryMap.get("随笔") ?? null,
    status: "draft",
  });

  // 示例文章没有真实模型可用，摘要由本地抽取生成
  for (const post of createdPosts) {
    await generateAndSaveSummary(post.id, { force: true });
  }

  const sampleMoments = [
    { content: "把博客的深色模式调好了，晚上看眼睛舒服多了。", daysAgo: 0, mood: "🙂" },
    { content: "今天在重构评论模块，把留言板和文章评论合并成了一张表，代码少了一半。", daysAgo: 2 },
    { content: "喝到一杯很好的手冲，记一下：埃塞俄比亚，水温 92℃，粉水比 1:15。", daysAgo: 5, location: "街角的咖啡店" },
    { content: "换了一个新的机械键盘，段落感很舒服，写代码都有动力了。", daysAgo: 11 },
    { content: "周末打算把旧博客的文章迁移过来。", daysAgo: 30 },
  ];
  for (const moment of sampleMoments) {
    await createMoment({
      content: moment.content,
      mood: moment.mood,
      location: moment.location,
      createdAt: daysAgo(moment.daysAgo),
    });
  }

  const first = await createMessage({
    nickname: "路过的朋友",
    content: "设计很干净，手机上看着也很舒服。",
    createdAt: daysAgo(1),
  });
  await replyMessage(first.id, "谢谢喜欢，欢迎常来。", "站长");

  await createMessage({
    nickname: "阿树",
    website: "https://example.com",
    content: "来踩踩，想和你交换友链。",
    createdAt: daysAgo(4),
  });
  await createMessage({
    nickname: "Mika",
    content: "请问文章里的代码块支持哪些语言？",
    createdAt: daysAgo(9),
  });

  if (createdPosts[0]) {
    await createMessage({
      postId: createdPosts[0].id,
      nickname: "路过的朋友",
      content: "目录结构清晰，看完也想自己搭一个。",
      createdAt: daysAgo(1),
    });
  }

  const sampleLinks = [
    { name: "示例博客 A", url: "https://example.com", description: "一个安静的技术博客。", category: "朋友" },
    { name: "示例博客 B", url: "https://example.org", description: "写前端，也写生活。", category: "朋友" },
    { name: "示例周刊", url: "https://example.net", description: "每周分享一篇值得读的文章。", category: "订阅" },
    { name: "设计灵感", url: "https://example.edu", description: "界面与排版灵感收集。", category: "工具" },
  ];
  for (const [index, link] of sampleLinks.entries()) {
    await createLink({ ...link, sortOrder: index, status: "approved" });
  }
  await createLink({
    name: "待审核的友链",
    url: "https://example.com/pending",
    description: "这条友链申请还没有审核。",
    status: "pending",
  });

  const [{ value: momentCount }] = await db.select({ value: count() }).from(moments);
  const [{ value: messageCount }] = await db.select({ value: count() }).from(messages);
  const [{ value: linkCount }] = await db.select({ value: count() }).from(links);
  console.log(
    `示例数据已写入：文章 ${createdPosts.length + 1}、说说 ${momentCount}、留言 ${messageCount}、友链 ${linkCount}`,
  );

  await shutdown();
}

main().catch(async (error) => {
  console.error("种子数据写入失败：", error);
  await shutdown(1);
});
