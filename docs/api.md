# 接口说明

所有接口都在 `/api/v1` 下，请求与响应都是 JSON（上传接口除外）。安卓客户端与 Web 前台共用这一套接口。

## 约定

**响应包**

成功时 HTTP 200 / 201，响应体：

```json
{ "code": 0, "message": "ok", "data": { } }
```

失败时 HTTP 状态码与 `code` 相同，`message` 是可以直接展示的中文提示：

```json
{ "code": 401, "message": "登录已失效，请重新登录", "data": null }
```

入参校验失败时，`message` 形如 `createdAt: Expected string, received null`（字段名加原因）。

**分页**

列表接口接受 `page`（默认 1）和 `pageSize`（默认 10，上限 50），返回：

```json
{
  "items": [ ],
  "pagination": { "page": 1, "pageSize": 10, "total": 42, "totalPages": 5 }
}
```

**鉴权**

- Web 后台用登录时写入的 Cookie 会话。
- 其它客户端用 `Authorization: Bearer <token>`，token 由登录接口返回。
- 登录、留言、友链申请按来源 IP 限流，超限返回 429。

## 公开接口

不需要登录。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/posts` | 已发布文章列表。`category`、`tag` 是 slug，`q` 是关键词，`sort` 取 `latest`（默认）/ `popular` / `oldest`；置顶文章排在最前 |
| GET | `/api/v1/posts/{slug}` | 文章详情：Markdown 原文、渲染后的 HTML、目录、上下篇、相关文章；AI 摘要关闭时不返回摘要 |
| GET | `/api/v1/posts/{slug}/markdown` | 文章的 Markdown 纯文本（不是响应包）。对外也可用 `/blog/{slug}.md` |
| POST | `/api/v1/posts/{slug}/view` | 浏览量加一 |
| GET | `/api/v1/moments` | 说说列表 |
| GET | `/api/v1/messages` | 已通过的留言。`postId` 不传时是留言板，传了是文章评论 |
| POST | `/api/v1/messages` | 提交留言或评论：`nickname`、`content` 必填，`email`、`website`、`postId`、`parentId` 选填。每 5 分钟最多 5 条 |
| GET | `/api/v1/links` | 已通过审核的友链 |
| POST | `/api/v1/links` | 申请友链：`name`、`url` 必填，`avatar`、`description`、`category` 选填。每小时最多 3 条 |
| GET | `/api/v1/categories` | 分类列表（含已发布文章数） |
| GET | `/api/v1/search?q=` | 全站搜索 |
| GET | `/api/v1/site` | 站点资料：名称、简介、社交链接等 |
| GET | `/api/v1/health` | 健康探针。始终返回 200，状态在 `data.status`（`ok` / `degraded`），另有应用、数据库、Redis 三项的 `ok`、`latencyMs`、`detail` |

## 认证

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | 登录：`username`、`password`，可选 `rememberMe`。返回 `token`、`expiresIn`（秒）和 `user`。带 `rememberMe` 时令牌有效期 180 天，否则 7 天。每 5 分钟最多 10 次 |
| POST | `/api/v1/auth/logout` | 退出登录：吊销当前会话并清除 Cookie |
| GET | `/api/v1/auth/me` | 当前登录用户 |
| PUT | `/api/v1/auth/password` | 修改密码：`currentPassword`、`newPassword`（至少 8 位） |

## 后台接口

需要登录。请求体里没传的字段在 PATCH 时不会被改动。

**概览与内容**

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/admin/stats` | 概览数据 |
| GET / POST | `/api/v1/admin/posts` | 文章列表（可按状态、分类、关键词筛选）/ 新建 |
| GET / PATCH / DELETE | `/api/v1/admin/posts/{id}` | 文章详情 / 修改 / 删除 |
| POST | `/api/v1/admin/posts/{id}/summary` | 重新生成 AI 摘要 |
| POST | `/api/v1/admin/preview` | 服务端渲染预览：`{ content }` |
| GET / POST | `/api/v1/admin/moments` | 说说列表 / 新建 |
| PATCH / DELETE | `/api/v1/admin/moments/{id}` | 修改 / 删除 |
| GET | `/api/v1/admin/messages` | 留言列表（可按状态筛选） |
| PATCH / DELETE | `/api/v1/admin/messages/{id}` | 改状态（`pending` / `approved` / `spam`）/ 删除 |
| POST | `/api/v1/admin/messages/{id}/reply` | 回复留言 |
| GET / POST | `/api/v1/admin/links` | 友链列表 / 新建 |
| PATCH / DELETE | `/api/v1/admin/links/{id}` | 修改 / 删除 |
| GET / POST | `/api/v1/admin/categories` | 分类列表 / 新建 |
| PATCH / DELETE | `/api/v1/admin/categories/{id}` | 修改 / 删除 |

**媒体**

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/admin/media` | 媒体库列表。`q` 搜索，`storage` 取 `local` / `s3` |
| DELETE | `/api/v1/admin/media/{id}` | 删除媒体 |
| POST | `/api/v1/admin/media/sync` | 把存储里的文件同步进媒体库 |
| POST | `/api/v1/admin/upload` | 上传图片：`multipart/form-data`，字段名 `file`。支持 PNG / JPG / WebP / GIF / AVIF，最大 5 MB，服务端会按文件头核对真实格式 |

**设置**

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / PUT | `/api/v1/admin/settings` | 站点资料 |
| GET / PUT | `/api/v1/admin/ai/settings` | AI 摘要设置 |
| POST | `/api/v1/admin/ai/test` | 测试 AI 接口 |
| GET / PUT | `/api/v1/admin/mail/settings` | 邮件设置 |
| POST | `/api/v1/admin/mail/test` | 发送测试邮件 |
| GET / PUT | `/api/v1/admin/storage` | 对象存储设置 |
| POST | `/api/v1/admin/storage/test` | 测试对象存储连接 |

**运维**

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/admin/ops/status` | 系统状态：应用、数据库、Redis、存储 |
| GET / DELETE | `/api/v1/admin/ops/logs` | 日志列表（可按级别、分类筛选）/ 清理日志（带 `days` 时只清 N 天前的） |
| GET / POST | `/api/v1/admin/ops/backups` | 备份列表 / 立即备份 |
| GET / DELETE | `/api/v1/admin/ops/backups/{name}` | 下载 / 删除备份 |
| POST | `/api/v1/admin/ops/backups/restore` | 从备份恢复 |
| POST | `/api/v1/admin/ops/cache` | 清理缓存（`site` / `dedupe` / `all`） |
| GET / PUT | `/api/v1/admin/ops/settings` | 运维设置（自动备份、日志保留等） |
| POST | `/api/v1/admin/ops/tasks/run` | 立即执行定时任务 |

## 媒体文件

上传后的图片通过下面两个地址对外提供，都是公开的、带长期缓存：

| 路径 | 说明 |
| --- | --- |
| `/api/uploads/{path}` | 本地磁盘上的文件 |
| `/api/media/{key}` | 对象存储的文件，由应用代理（只在对象存储没有配置对外访问地址时使用） |

后台「设置 → 对象存储」里配置了对外访问地址后，新上传的文件会直接返回那个地址。
