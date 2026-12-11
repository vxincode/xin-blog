# 贡献指南

感谢愿意参与这个项目。

## 报告问题

- 先搜一遍已有的 issue，避免重复。
- 缺陷请用「Bug 报告」模板，写清楚复现步骤、预期结果和实际结果，并附上浏览器与系统版本。
- 功能建议请用「功能建议」模板，说明想解决的问题，而不只是想要的功能。
- 安全问题不要开公开 issue，按 [SECURITY.md](SECURITY.md) 私下报告。

## 开发环境

需要 Node.js 22，以及本机可访问的 PostgreSQL 和 Redis。

```bash
npm install
cp .env.example .env     # 改 DATABASE_URL / REDIS_URL / AUTH_SECRET，指向本机的服务
npm run db:migrate
npm run db:seed
npm run dev
```

PostgreSQL 和 Redis 可以直接装在本机，也可以用 Docker 起。注意 `docker-compose.yml` 默认不对宿主机暴露这两个端口，只用 compose 起依赖时需要自己加端口映射。完全用 Docker 跑整套服务则是 `docker compose up -d --build`。

## 提交改动

1. Fork 仓库，从 `main` 拉一个分支，名字用 `fix/xxx`、`feat/xxx` 这样的前缀。
2. 改动尽量小而集中，一个 PR 只做一件事。
3. 提交前在本地跑一遍检查：

   ```bash
   npm run typecheck
   npm run build
   ```

4. 提交信息写清楚做了什么、为什么这么做，中英文都可以。
5. 发起 PR，描述改动与动机，关联相关的 issue。

## 代码约定

- TypeScript 严格模式，2 空格缩进，文件末尾留一个换行。
- 页面与组件放在 `src/app` 与 `src/components`；业务逻辑放在 `src/server/services`，不要写在路由处理函数里。
- 所有接口入参用 `src/server/validators.ts` 里的 zod schema 校验；响应统一走 `src/server/lib/response.ts` 的 `ok` / `fail` / `paginated`。
- 数据库改动要同时提交 `drizzle/` 里生成的迁移。
- 界面文案是中文，直接写在代码里。
- 新增环境变量时，同步更新 `.env.example` 和 `docs/deployment.md`。

## 现状

目前仓库没有自动化测试，也没有配置 ESLint，CI 只跑类型检查和生产构建。
补测试或接入 lint 的 PR 非常欢迎。
