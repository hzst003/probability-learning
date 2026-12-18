import type { Metadata } from "next";
import { AppSidebar } from "./components/AppSidebar";
import { HeroSection } from "./components/HeroSection";
import { LessonList } from "./components/LessonList";
import { StageGrid } from "./components/StageGrid";
import { StatisticsOverview } from "./components/StatisticsOverview";

export const metadata: Metadata = {
  title: {
    absolute: "概率论互动学习实验室 | Probability Lab",
  },
  description:
    "从真实问题出发，通过数学原理、公式推导和互动实验学习概率论。",
};

export default function ProbabilityHomePage() {
  return (
    <div className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex gap-8">
        <AppSidebar />
        <div className="min-w-0 flex-1 space-y-6 sm:space-y-10">
          <HeroSection />
          <StatisticsOverview />
          <StageGrid />
          <section
            id="lab"
            className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-6 shadow-sm sm:px-6 sm:py-8"
          >
            <h2 className="text-xl font-semibold text-[#0F172A]">实验室</h2>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-[#64748B]">
              每一课都预留了可视化实验面板。后续将逐步接入 Plotly、D3 与 Math.js，
              把抽象公式变成可操作的互动实验。当前阶段已完成平台基础架构与 100 课路由。
            </p>
          </section>
          <LessonList />
        </div>
      </div>
    </div>
  );
}
