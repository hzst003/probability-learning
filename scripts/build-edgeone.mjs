// 腾讯 EdgeOne Pages 构建脚本：跨平台设置环境变量并执行静态导出。
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_EXPORT: "1" },
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

if (!existsSync("out/index.html")) {
  console.error("构建完成但未找到 out/index.html，静态导出可能失败。");
  process.exit(1);
}

console.log("EdgeOne 静态产物已生成：out/");
