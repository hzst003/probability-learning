import Link from "next/link";
import { SearchX } from "lucide-react";

export default function LessonNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[720px] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
        <SearchX className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-semibold text-[#0F172A]">未找到该课程</h1>
      <p className="mt-3 text-sm leading-7 text-[#64748B]">
        你访问的课程 ID 不存在或格式不正确。请使用两位课程编号，例如
        /probability/lesson/01。
      </p>
      <Link
        href="/probability#courses"
        className="mt-6 inline-flex rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
      >
        返回课程目录
      </Link>
    </div>
  );
}
