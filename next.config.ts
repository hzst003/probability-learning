import type { NextConfig } from "next";

// 腾讯 EdgeOne Pages：以纯静态站点（output: "export"）部署，产物目录为 out/。
// 由 `npm run build:edgeone` 设置 NEXT_EXPORT=1 触发。
const isStaticExport = process.env.NEXT_EXPORT === "1";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(isStaticExport
    ? {
        // 静态导出暂不支持 Cache Components / Partial Prefetching
        output: "export" as const,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        cacheComponents: true,
        partialPrefetching: true,
      }),
};

export default nextConfig;
