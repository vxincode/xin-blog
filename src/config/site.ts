/**
 * 站点静态默认值。
 * 可在后台「站点设置」里覆盖的内容以数据库为准，这里只提供首次种子数据与兜底。
 */
export const siteConfig = {
  name: "我的博客",
  /** 像素字 Logo 使用的拉丁字母，建议 2–4 个字符 */
  brand: "BLOG",
  tagline: "写代码，也记录生活。",
  description: "一个安静的个人博客：文章、说说、留言和友链。",
  bio: "写代码，也记录生活。",
  location: "中国",
  email: "hello@example.com",
  timezone: "Asia/Shanghai",
  /** 导航菜单使用英文 */
  nav: [
    { label: "Blog", href: "/blog" },
    { label: "Moments", href: "/moments" },
    { label: "Guestbook", href: "/guestbook" },
    { label: "Links", href: "/links" },
  ],
  blogHeading: "记录开发、技术和日常的思考。",
  guestbookIntro: "想说什么都可以写在这里。",
  linksIntro: "这些是我常读的博客和朋友们的网站。",
  linksApplyHint: "想交换友链？填写下面的表单，审核通过后会出现在列表里。",
  /** 页脚「Deployed on」 */
  deployedOn: "Docker",
  typeface: "Geist",
} as const;

/** 首页各区块的默认内容（都是占位数据，可在后台「站点设置」里修改） */
export const homeDefaults = {
  intro: [
    "这里是个人博客，用来记录做过的东西和正在做的事。",
    "平时写代码，也折腾一些自己用得上的小工具。遇到的问题和后续的修改会一起记下来。",
    "这个网站本身也是其中一个项目：Next.js 写的前后端，PostgreSQL 存数据，Redis 做缓存与限流，Docker 部署。",
    "除了文章、说说、留言和友链，还有 AI 摘要、媒体库（MinIO 对象存储）、邮件通知和一套运维后台。",
  ],
  stack: [
    { label: "语言", items: ["TypeScript"] },
    { label: "前端", items: ["React", "Next.js", "Tailwind CSS", "shadcn/ui", "Motion"] },
    { label: "后端与数据", items: ["Node.js", "PostgreSQL", "Drizzle", "Redis"] },
    { label: "基础设施", items: ["Docker", "MinIO", "Git"] },
  ],
  education: [
    {
      school: "你的学校",
      from: "09.2022",
      to: "06.2026",
      degree: "本科",
      field: "专业名称",
      bullets: ["在这里写一条经历。", "再写一条。"],
    },
  ],
  projects: [
    {
      name: "个人博客",
      description: "Next.js 全栈博客：文章、说说、留言、友链和 AI 摘要。",
      detail: [
        "前后端都在一个仓库里：页面是服务端组件，接口用 Route Handler 写，安卓端复用同一套接口。",
        "数据放在 PostgreSQL，Redis 负责限流、去重和缓存，部署用 Docker Compose。",
      ],
      links: [],
      tags: ["TypeScript", "Next.js", "React", "Tailwind CSS", "PostgreSQL", "Redis", "Docker"],
      url: "",
      metric: null,
    },
    {
      name: "安卓客户端",
      description: "同一套接口的 Android 客户端，正在开发中。",
      detail: ["登录后用 Bearer Token 调用 /api/v1 下的接口，文章正文直接使用服务端渲染好的 HTML。"],
      links: [],
      tags: ["Kotlin", "Android"],
      url: "",
      metric: null,
    },
  ],
  githubUsername: "",
  sourceCode: "",
  license: "",
  inspiredBy: [
    { label: "anxforever.cn", href: "https://anxforever.cn" },
    { label: "Tailwind CSS", href: "https://tailwindcss.com" },
    { label: "shadcn/ui", href: "https://ui.shadcn.com" },
  ],
};

export const PAGE_SIZE = 10;
export const MOMENTS_PAGE_SIZE = 10;
export const MESSAGES_PAGE_SIZE = 20;
