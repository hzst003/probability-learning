// 腾讯 EdgeOne Pages 构建脚本：跨平台设置环境变量并执行静态导出。
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_EXPORT: "1" },
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

// Next 将路由片段预取文件导出为目录结构（__next.a/b/c.txt），
// 而客户端按扁平文件名（__next.a.b.c.txt）请求。静态托管上这会 404，
// 若托管方对 404 回退返回 HTML，还会导致 RSC 解析失败。这里补一份扁平副本。
function flattenSegmentFiles(root) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const full = join(root, entry.name);
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith("__next.")) {
      const walk = (dir, prefix) => {
        for (const child of readdirSync(dir, { withFileTypes: true })) {
          const childPath = join(dir, child.name);
          if (child.isDirectory()) {
            walk(childPath, `${prefix}.${child.name}`);
          } else {
            copyFileSync(childPath, join(root, `${prefix}.${child.name}`));
          }
        }
      };
      walk(full, entry.name);
    } else if (entry.name !== "_next") {
      flattenSegmentFiles(full);
    }
  }
}

if (existsSync("out")) {
  flattenSegmentFiles("out");
}

// EdgeOne 返回的 .js 没有 charset，浏览器会把 UTF-8 中文按错误编码解码，
// 导致水合失败（React #418）和乱码。把 JS 中的非 ASCII 字符转成 \uXXXX，
// 使产物与服务器字符集设置无关。
function escapeNonAsciiInJs(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      escapeNonAsciiInJs(full);
    } else if (entry.name.endsWith(".js")) {
      const source = readFileSync(full, "utf8");
      // eslint-disable-next-line no-control-regex
      if (!/[^\x00-\x7f]/.test(source)) continue;
      const escaped = source.replace(
        /[^\x00-\x7f]/g,
        (ch) => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0"),
      );
      writeFileSync(full, escaped);
    }
  }
}

if (existsSync("out/_next")) {
  escapeNonAsciiInJs("out/_next");
}

if (!existsSync("out/index.html")) {
  console.error("构建完成但未找到 out/index.html，静态导出可能失败。");
  process.exit(1);
}

console.log("EdgeOne 静态产物已生成：out/");
