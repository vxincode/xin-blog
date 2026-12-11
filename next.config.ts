import { readFileSync } from "node:fs";
import type { NextConfig } from "next";

/** 构建时从 lock 文件读取核心依赖的精确版本，供页脚展示 */
function readStackVersions(): string {
  try {
    const lock = JSON.parse(readFileSync("./package-lock.json", "utf8")) as {
      packages?: Record<string, { version?: string }>;
    };
    return ["next", "react", "tailwindcss", "drizzle-orm"]
      .map((name) => {
        const version = lock.packages?.[`node_modules/${name}`]?.version;
        return version ? `${name}@${version}` : null;
      })
      .filter(Boolean)
      .join(",");
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  // 独立产物，Docker 镜像只拷贝运行所需文件
  output: "standalone",
  // 这些包体积大且含动态加载的资源，交给 Node 直接解析
  serverExternalPackages: ["shiki", "rehype-pretty-code"],
  poweredByHeader: false,
  async rewrites() {
    return [
      // 文章的 Markdown 版本：对外是 /blog/<slug>.md，内部交给 API 路由处理
      { source: "/blog/:slug.md", destination: "/api/v1/posts/:slug/markdown" },
    ];
  },
  env: {
    BUILD_STACK: readStackVersions(),
    // 后台「设置 → 对象存储」要显示 MinIO 暴露到宿主机的端口，
    // 服务端环境变量浏览器读不到，这里转成可公开读取的变量（只暴露端口，不涉及密钥）
    NEXT_PUBLIC_MINIO_API_PORT: process.env.MINIO_API_PORT ?? "9000",
    NEXT_PUBLIC_MINIO_CONSOLE_PORT: process.env.MINIO_CONSOLE_PORT ?? "9001",
  },
};

export default nextConfig;
