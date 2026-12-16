import { BriefcaseBusiness } from "lucide-react";
import type { Lesson } from "../types";
import { LessonSection } from "./LessonSection";

interface ApplicationPanelProps {
  lesson: Lesson;
}

export function ApplicationPanel({ lesson }: ApplicationPanelProps) {
  return (
    <LessonSection
      index={6}
      title="现实应用"
      description="看看这些知识会在哪些场景中派上用场。"
    >
      <div className="flex gap-3">
        <BriefcaseBusiness className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
        <div className="space-y-3 text-sm leading-7 text-[#64748B]">
          <p className="text-[#0F172A]">
            「{lesson.title}」可用于理解并改进如下方向的问题：
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>风险评估与决策分析</li>
            <li>数据驱动的业务预测</li>
            <li>工程可靠性与质量控制</li>
            <li>科学研究中的不确定性量化</li>
          </ul>
          <p>
            具体行业案例与项目练习将在后续教学内容中补充，当前先建立统一的应用入口结构。
          </p>
        </div>
      </div>
    </LessonSection>
  );
}
