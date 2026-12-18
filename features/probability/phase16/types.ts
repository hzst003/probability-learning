/**
 * 「统计推断」第 81—85 课（单样本检验、双样本检验、方差分析、卡方检验、相关性分析）课程内容类型。
 * 与第 76—80 课保持同样的 11 个教学步骤 + 课程标题 + 上一课 / 下一课导航。
 */
import type { Phase02Formula, Phase02KnowledgeBlock, Phase02Summary, Phase02TocItem } from "../phase02/types";
import type { Phase03DataTable, Phase03Derivation, Phase03QuizQuestion } from "../phase03/types";
import type { Phase04NextLesson } from "../phase04/types";

export type Phase16InteractiveId = "oneSampleTestLab" | "twoSampleTestLab" | "anovaLab" | "chiSquareLab" | "correlationLab";

export type Phase16FigureId =
  | "one-sample-curve"
  | "one-sample-p-vs-n"
  | "welch-vs-pooled"
  | "two-population-overlap"
  | "anova-f-curve"
  | "familywise-error"
  | "chi-square-curve"
  | "chi-square-null-sim"
  | "correlation-gallery"
  | "correlation-p-vs-n";

export interface Phase16Figure {
  id: Phase16FigureId;
  title: string;
  caption: string;
}

export interface Phase16Interactive {
  id: Phase16InteractiveId;
  title: string;
  description: string;
  steps: string[];
}

export interface Phase16LessonContent {
  id: number;
  title: string;
  english: string;
  question: string;
  intro: {
    scenario: string;
    question: string;
    thinking: string[];
    reveal: string;
  };
  goals: string[];
  knowledge: Phase02KnowledgeBlock[];
  formulas: Phase02Formula[];
  derivations: Phase03Derivation[];
  data: {
    tables: Phase03DataTable[];
    observations: string[];
  };
  figures: Phase16Figure[];
  interactive: Phase16Interactive;
  analysis: {
    observations: string[];
    cautions: string[];
  };
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE16_STAGE_TITLE = "阶段 9：统计推断与回归分析（81—85 课：常用假设检验与相关分析）";

export const PHASE16_LESSON_IDS = [81, 82, 83, 84, 85] as const;

export const PHASE16_TOC: Phase02TocItem[] = [
  { id: "scenario", label: "1 现实问题" },
  { id: "goals", label: "2 学习目标" },
  { id: "knowledge", label: "3 基础概念" },
  { id: "formula", label: "4 数学公式" },
  { id: "derivation", label: "5 逐步推导" },
  { id: "data", label: "6 数字案例" },
  { id: "figures", label: "7 动态图表" },
  { id: "interactive", label: "8 交互实验" },
  { id: "analysis", label: "9 结果分析" },
  { id: "exercises", label: "10 练习题" },
  { id: "summary", label: "11 本课总结" },
];

export const PHASE16_RELATION: { id: number; question: string; hint: string }[] = [
  {
    id: 81,
    question: "产品平均尺寸是否达标？",
    hint: "一个总体均值 vs 标准值：$z=(\\bar x-\\mu_0)/(\\sigma/\\sqrt n)$ 或 $t=(\\bar x-\\mu_0)/(s/\\sqrt n)$。",
  },
  {
    id: 82,
    question: "两条生产线质量是否不同？",
    hint: "两个独立总体均值：Welch $t=(\\bar x_1-\\bar x_2)/\\sqrt{s_1^2/n_1+s_2^2/n_2}$。",
  },
  {
    id: 83,
    question: "三种生产工艺如何比较？",
    hint: "多个总体均值：$F=\\mathrm{MSB}/\\mathrm{MSW}$，拒绝后再做事后比较。",
  },
  {
    id: 84,
    question: "缺陷类型与生产线是否有关联？",
    hint: "两个分类变量：$\\chi^2=\\sum(O-E)^2/E$，先检查期望频数。",
  },
  {
    id: 85,
    question: "广告投入与销售额是否相关？",
    hint: "两个数值变量：$r$ 描述线性关系，$t=r\\sqrt{n-2}/\\sqrt{1-r^2}$；相关 ≠ 因果。",
  },
];

/** 下一段入口（第 86 课） */
export const PHASE16_NEXT = { id: 86, title: "一元线性回归" };
