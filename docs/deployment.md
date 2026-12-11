# 部署与运维

## 环境要求

- 一台 Linux 服务器，Docker 与 Docker Compose（v2）
- 一个解析到这台服务器的域名（只在需要 HTTPS 时）
- 开放端口：HTTP 模式只需要应用自己；HTTPS 模式需要 80 / 443

## 配置

所有配置都在 `.env` 里，复制模板后逐项修改：

```bash
cp .env.example .env
```

必须改的：

| 变量 | 说明 |
| --- | --- |
| `POSTGRES_PASSWORD` | 数据库密码。不要包含 `@ : / # %`，它们会破坏连接串 |
| `AUTH_SECRET` | 登录令牌签名密钥，用 `openssl rand -hex 32` 生成 |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 首次启动时创建的后台账号 |
| `SITE_URL` | 站点对外地址，用于 canonical、RSS、sitemap |
| `SEED_SAMPLE` | 生产环境设为 `false`，不写入示例文章、说说、留言和友链 |

按需配置的：

| 变量 | 说明 |
| --- | --- |
| `SITE_DOMAIN` / `SITE_DOMAIN_WWW` | HTTPS 证书用的域名，`www` 会跳转到主域名 |
| `SITE_TIMEZONE` | 定时备份与日志清理按它判断「今天」 |
| `AI_BASE_URL` / `AI_API_KEY` / `AI_MODEL` | OpenAI 兼容接口；留空时摘要回退到本地抽取 |
| `STORAGE_DRIVER` | `local`（默认）或 `s3` |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | MinIO 的后台账号，同时作为应用默认的对象存储凭据 |
| `SMTP_*` | 邮件通知；留空时可以在后台「设置 → 邮件」里填写 |
| `APP_PORT` | 应用在宿主机上暴露的端口，默认 3000 |

后台里的设置（站点资料、AI、邮件、对象存储、运维）优先于 `.env`，`.env` 相当于初始值。

## 启动

```bash
docker compose up -d --build
```

启动顺序由 compose 保证：数据库与 Redis 健康 → `migrate` 容器跑迁移并确保后台账号存在 → 应用启动。
应用只监听 `127.0.0.1:3000`，数据库与 Redis 只在 compose 内部网络里，不占用宿主机端口。

HTTPS：

```bash
docker compose --profile tls up -d --build
```

Caddy 会自动申请并续期 Let's Encrypt 证书，需要 80 / 443 能从公网访问、域名已解析到本机。

## 更新

```bash
git pull
docker compose up -d --build
```

改了 `src/server/db/schema.ts` 之后，先在本地生成迁移（`npm run db:generate`）并提交，再更新。

## 数据与备份

| 数据 | 位置 | 说明 |
| --- | --- | --- |
| 数据库 | `postgres-data` 卷 | |
| Redis | `redis-data` 卷 | 缓存、限流计数与登录会话；数据丢失后所有人需要重新登录 |
| 上传的图片 | `uploads` 卷，或对象存储 | |
| 数据库备份 | `backups` 卷 | 后台「运维 → 备份」里手动备份或开启每日自动备份 |

备份文件里包含密码哈希和密钥，只允许管理员下载，也不要提交到版本库（`.gitignore` 已排除 `backups/`）。

## 运维面板

后台「运维」页提供：

- 健康探针与系统状态（应用、数据库、Redis、存储）
- 日志筛选、分页与清理
- 数据库备份、下载、删除与恢复
- 缓存清理
- 定时任务（自动备份、旧备份与旧日志清理）的设置与手动执行

公开的健康探针在 `GET /api/v1/health`，可以直接接给监控。

## 安全建议

- 上线前改掉 `.env` 里所有 `CHANGE_ME`，尤其是 `AUTH_SECRET` 和后台密码。
- 数据库、Redis、MinIO 都不对公网暴露；MinIO 的端口只绑在 `127.0.0.1`。
- 备份文件不要放在能被直接访问到的目录。
- 升级前先在后台做一次备份。
