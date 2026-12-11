# 第三方许可

本项目以 [MIT](LICENSE) 许可发布。下面列出随项目分发或构建进产物的第三方组件。

## 字体

| 组件 | 许可 | 来源 |
| --- | --- | --- |
| Geist Sans / Geist Mono | SIL Open Font License 1.1 | npm 包 `geist`（包内自带许可证文件） |
| Caveat | SIL Open Font License 1.1 | npm 包 `@fontsource-variable/caveat`（包内自带许可证文件） |

## 主要依赖

| 组件 | 许可 |
| --- | --- |
| Next.js、React、React DOM | MIT |
| Tailwind CSS、clsx、tailwind-merge | MIT |
| `class-variance-authority` | Apache-2.0 |
| Radix UI | MIT |
| Lucide 图标（`lucide-react`） | ISC |
| Drizzle ORM、Drizzle Kit | Apache-2.0 |
| PostgreSQL 客户端 `pg` | MIT |
| Redis 客户端 `ioredis` | MIT |
| `jose`（JWT） | MIT |
| `zod` | MIT |
| unified、remark、rehype、shiki | MIT |
| `nodemailer` | MIT-0 |
| `@aws-sdk/client-s3`、`@aws-sdk/s3-request-presigner` | Apache-2.0 |
| `simple-icons` | CC0-1.0 |
| `motion`、`sonner`、`date-fns`、`cmdk` | MIT |

完整清单与精确版本见 `package-lock.json`，每个包的许可证以它自己的仓库为准。

## 部署时用到的镜像

PostgreSQL、Redis、MinIO、Caddy、Mailpit 都是各自项目发布的官方镜像，许可分别为 PostgreSQL License、BSD-3-Clause、AGPL-3.0（MinIO）、Apache-2.0（Caddy）、MIT（Mailpit）。它们不随本仓库分发。
