"use client";

import dynamic from "next/dynamic";
import { FlaskConical } from "lucide-react";
import { LessonSection } from "./LessonSection";

const ExperimentChartPlaceholder = dynamic(
  () => import("./ExperimentChartPlaceholder"),
  {
    ssr: false,
    loading: () => (
      <div className="experiment-slot text-sm text-[#64748B]">
        正在准备实验画布…
      </div>
    ),
  },
);

interface ExperimentPanelProps {
  lessonTitle: string;
}

export function ExperimentPanel({ lessonTitle }: ExperimentPanelProps) {
  return (
    <LessonSection
      index={5}
      title="可视化实验"
      description="预留 Plotly、D3、Math.js 的接入位置。"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 text-sm leading-7 text-[#64748B]">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
          <p>
            「{lessonTitle}」的互动实验将在后续课程开发阶段完成。当前页面已预留浏览器端可视化扩展结构，避免在服务端直接访问 window。
          </p>
        </div>
        <ExperimentChartPlaceholder />
      </div>
    </LessonSection>
  );
}
