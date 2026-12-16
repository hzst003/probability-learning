import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatLessonId } from "@/features/probability/utils/lessonHelpers";
import { ProgressIndicator } from "./ProgressIndicator";

interface PhaseHeaderProps {
  lessonId: number;
  title: string;
}

export function PhaseHeader({ lessonId, title }: PhaseHeaderProps) {
  return (
    <header className="space-y-4 border-b border-[#E2E8F0] pb-5">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-[#64748B]">
        <Link href="/probability" className="hover:text-[#2563EB]">
          首页
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/probability#stages" className="hover:text-[#2563EB]">
          第一阶段
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#0F172A]">第 {formatLessonId(lessonId)} 课</span>
      </nav>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-[#7C3AED]">
            随机事件与概率基础
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl bg-[#0F172A] px-3 text-sm font-semibold text-white">
              {formatLessonId(lessonId)}
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
              {title}
            </h1>
          </div>
        </div>
        <ProgressIndicator current={lessonId} />
      </div>
    </header>
  );
}
