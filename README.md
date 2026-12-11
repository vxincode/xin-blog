# XIN 博客

[![CI](https://github.com/vxincode/xin-blog/actions/workflows/ci.yml/badge.svg)](https://github.com/vxincode/xin-blog/actions/workflows/ci.yml)

自托管的个人博客系统：Next.js 全栈应用，自带管理后台、AI 摘要、媒体库、邮件通知和运维面板。
配套的安卓后台客户端在 [vxincode/xin-android](https://github.com/vxincode/xin-android)，复用同一套 `/api/v1` 接口。

线上实例：<https://xin.lt>

## 截图

| 首页 | 首页（深色） |
| --- | --- |
| ![首页](docs/screenshots/home.png) | ![首页深色](docs/screenshots/home-dark.png) |

![文章页](docs/screenshots/post.png)

<img src="docs/screenshots/home-mobile.png" width="300" alt="移动端首页" />

## 功能

**前台**

- 文章：Markdown 写作，代码高亮、自动目录、阅读时长、浏览计数、上下篇与相关文章
- 说说、留言板（也用于文章评论）、友链申请
- 全站搜索、RSS、sitemap、robots.txt、llms.txt、index.md
- 深色模式、响应式布局

**后台**（`/admin`）

- 概览：文章 / 说说 / 浏览 / 待处理数量
- 内容：文章、说说、留言审核、友链、分类、媒体库
- 设置：站点资料、AI 摘要、邮件、对象存储
- 运维：健康探针、系统状态、日志、数据库备份与恢复、缓存清理、定时任务

**接口**

- 公开只读接口与后台管理接口，统一响应包 `{ code, message, data }`
- Web 后台用 Cookie 会话；其它客户端用 Bearer 令牌（登录时带 `rememberMe` 可签发 180 天令牌）
- 详见 [接口说明](docs/api.md)

## 技术栈

| 层 | 用什么 |
| --- | --- |
| 框架 | Next.js 16（App Router，standalone 产物）、React 19、TypeScript |
| 样式 | Tailwind CSS 4、shadcn/ui 风格的组件、Geist 与 Caveat 字体 |
| 数据 | PostgreSQL 18 + Drizzle ORM（迁移在 `drizzle/`）、Redis 8（缓存、限流） |
| 存储 | 本地磁盘，或 S3 兼容的对象存储（MinIO） |
| 邮件 | SMTP（nodemailer） |
| AI | OpenAI 兼容接口生成摘要；不可用时回退到本地抽取式摘要 |
| 部署 | Docker Compose（app / postgres / redis / minio / caddy），Caddy 自动签发 HTTPS 证书 |

## 快速开始（Docker）

```bash
cp .env.example .env          # 把所有 CHANGE_ME 改成实际值
docker compose up -d --build  # 首次启动会跑数据库迁移并创建后台账号
```

打开 <http://localhost:3000>，后台在 <http://localhost:3000/admin>，账号是 `.env` 里的 `ADMIN_USERNAME` / `ADMIN_PASSWORD`。

- `AUTH_SECRET` 用 `openssl rand -hex 32` 生成。
- 数据库密码不要包含 `@ : / # %`，它们会破坏连接串。
- 生产环境把 `SEED_SAMPLE` 设为 `false`，这样不会写入示例文章。

可选的启动方式：

- HTTPS：`docker compose --profile tls up -d --build`，域名填在 `.env` 的 `SITE_DOMAIN` / `SITE_DOMAIN_WWW`，需要 80 / 443 端口可从公网访问。
- 本地邮件测试：`docker compose --profile dev up -d mailpit`，Web 界面在 <http://localhost:8225>。

更多细节见 [部署与运维](docs/deployment.md)。

## 本地开发

需要 Node.js 22、PostgreSQL 和 Redis。

```bash
npm install
cp .env.example .env   # 按本地环境改 DATABASE_URL / REDIS_URL / AUTH_SECRET
npm run db:migrate     # 建表
npm run db:seed        # 创建后台账号
npm run dev            # http://localhost:3000
```

| 脚本 | 作用 |
| --- | --- |
| `npm run dev` | 开发服务器 |
| `npm run build` | 生产构建（standalone 产物） |
| `npm run start` | 以普通 Node 方式运行构建结果 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run db:generate` | 改了 `src/server/db/schema.ts` 之后生成迁移 |
| `npm run db:migrate` | 执行迁移 |
| `npm run db:seed` | 确保后台账号存在，可选写入示例数据 |
| `npm run db:studio` | Drizzle Studio，可视化查看数据 |

国内网络下载依赖慢时，可以在 `.npmrc` 里写 `registry=https://registry.npmmirror.com`（这个文件不进版本库）。

## 目录结构

```
src/
├── app/
│   ├── (site)/          前台页面：首页、文章、说说、留言板、友链
│   ├── admin/           后台页面
│   ├── api/             接口：/api/v1（公开与后台）、/api/uploads、/api/media
│   ├── rss.xml/ sitemap.ts robots.ts llms.txt/ index.md/
├── components/          site（前台）、admin（后台）、ui（基础组件）
├── config/              站点默认值、技术栈图标
├── hooks/ lib/          前端工具
└── server/
    ├── ai/              AI 摘要
    ├── auth/            会话与令牌
    ├── db/              Drizzle schema 与数据库连接
    ├── lib/             Markdown 渲染、响应包、限流等
    ├── services/        业务逻辑（文章、说说、媒体、运维……）
    └── validators.ts    入参校验（zod）
drizzle/                 数据库迁移
scripts/                 迁移与种子脚本
docs/                    接口与部署文档
```

## 文档

- [接口说明](docs/api.md)
- [部署与运维](docs/deployment.md)
- [贡献指南](CONTRIBUTING.md)
- [安全政策](SECURITY.md)

## 许可

[MIT](LICENSE)。字体与主要依赖的许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
