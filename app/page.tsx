import Link from "next/link";

// 静态导出下 redirect() 会生成 __next_error__ 外壳页，依赖客户端 JS 才能跳转，
// 在静态托管（如 EdgeOne Pages）上容易出现 “This page couldn't load”。
// 这里改用 meta refresh 完成纯 HTML 跳转，并提供手动入口兜底。
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <meta httpEquiv="refresh" content="0;url=/probability/" />
      <h1 className="text-2xl font-semibold">概率论互动学习实验室</h1>
      <p className="text-[#64748b]">正在跳转到课程首页……</p>
      <Link
        href="/probability/"
        className="rounded-lg bg-[#2563eb] px-4 py-2 text-white"
      >
        点击进入课程
      </Link>
    </main>
  );
}
