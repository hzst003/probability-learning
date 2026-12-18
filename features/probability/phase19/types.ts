/**
 * 「高级概率与综合应用」第 96—100 课（贝叶斯推断、信息熵、综合项目）课程内容类型。
 * 沿用第 91—95 课的 13 个教学步骤结构，只替换交互实验与图形的编号。
 */
import type { Phase02TocItem } from "../phase02/types";
import type { Phase18LessonBody } from "../phase18/types";
import { PHASE18_TOC } from "../phase18/types";

export type Phase19InteractiveId =
  | "bayesianInferenceLab"
  | "informationEntropyLab"
  | "productionRiskSimulator"
  | "failurePredictionLab"
  | "productionDataLab";

export type Phase19FigureId = "base-rate" | "binary-entropy" | "risk-not-additive" | "hazard-shapes" | "sample-size-certainty";

export interface Phase19Figure {
  id: Phase19FigureId;
  title: string;
  caption: string;
}

export type Phase19LessonContent = Omit<Phase18LessonBody, "interactive"> & {
  interactive: Phase18LessonBody["interactive"] & { id: Phase19InteractiveId };
  figures: Phase19Figure[];
};

export const PHASE19_STAGE_TITLE = "阶段 10：高级概率与综合应用（96—100 课：贝叶斯推断、信息熵与综合实践）";

export const PHASE19_LESSON_IDS = [96, 97, 98, 99, 100] as const;

export const PHASE19_TOC: Phase02TocItem[] = PHASE18_TOC;

export const PHASE19_RELATION: { id: number; question: string; hint: string }[] = [
  {
    id: 96,
    question: "检测报警后，产品真的坏了吗？",
    hint: "后验 ∝ 先验 × 似然：$P(F\\mid +)=\\dfrac{P(+\\mid F)P(F)}{P(+)}$；重复测量不能当作独立新证据。",
  },
  {
    id: 97,
    question: "哪条生产线的结果更难预测？",
    hint: "信息熵 $H=-\\sum p_i\\log_2p_i$：分布越均匀越大，确定结果时为 0；熵 ≠ 风险。",
  },
  {
    id: 98,
    question: "一个月的生产风险损失可能有多大？",
    hint: "蒙特卡洛模拟 + 条件概率规则：期望损失、损失分布、95% 分位数。",
  },
  {
    id: 99,
    question: "哪些设备接下来最可能故障？",
    hint: "Kaplan–Meier + 指数 / 威布尔模型：条件故障概率 $1-S(t+\\Delta)/S(t)$。",
  },
  {
    id: 100,
    question: "如何完整分析一份真实生产数据？",
    hint: "数据检查 → 概率估计与区间 → 条件概率 → 分布检验 → 贝叶斯比较 → 风险预测 → 结论。",
  },
];
