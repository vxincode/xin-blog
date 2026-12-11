# syntax=docker/dockerfile:1

# ---------- 依赖 ----------
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

# ---------- 构建 ----------
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# 所有页面都在请求时渲染，构建阶段不会连接数据库。
# 这里给环境变量校验提供占位值，避免因为缺少 .env 而构建失败。
ARG DATABASE_URL=postgresql://blog:blog@localhost:5432/blog
ARG REDIS_URL=redis://localhost:6379
ARG AUTH_SECRET=build-time-placeholder-secret
ARG SITE_URL=http://localhost:3000
ENV DATABASE_URL=$DATABASE_URL \
    REDIS_URL=$REDIS_URL \
    AUTH_SECRET=$AUTH_SECRET \
    SITE_URL=$SITE_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 数据库迁移与初始化 ----------
# 需要 tsx 与完整依赖，单独作为一个阶段，由 compose 在应用启动前运行一次
FROM node:22-alpine AS migrate
WORKDIR /app
RUN apk add --no-cache libc6-compat
ENV NODE_ENV=production
COPY package.json package-lock.json .npmrc ./
# 迁移与种子脚本用的是 devDependencies（tsx、drizzle-kit），生产模式下要显式带上
RUN npm ci --no-audit --no-fund --include=dev
COPY . .
CMD ["sh", "-c", "npm run db:migrate && npm run db:seed"]

# ---------- 运行 ----------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs \
  && mkdir -p /app/uploads /app/backups \
  && chown -R nextjs:nodejs /app/uploads /app/backups

# standalone 产物已包含运行所需的 node_modules
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
