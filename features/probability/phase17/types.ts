/**
 * 「统计推断与回归分析」第 86—90 课（一元回归、最小二乘、多元回归、残差分析、综合应用）课程内容类型。
 * 与第 81—85 课保持同样的 11 个教学步骤 + 课程标题 + 上一课 / 下一课导航。
 */
import type { Phase02Formula, Phase02KnowledgeBlock, Phase02Summary, Phase02TocItem } from "../phase02/types";
import type { Phase03DataTable, Phase03Derivation, Phase03QuizQuestion } from "../phase03/types";
import type { Phase04NextLesson } from "../phase04/types";

export type Phase17InteractiveId = "simpleRegressionLab" | "leastSquaresLab" | "multipleRegressionLab" | "residualLab" | "modelWorkflowLab";

export type Phase17FigureId =
  | "fit-and-residuals"
  | "extrapolation-risk"
  | "sse-heatmap"
  | "why-square"
  | "simple-vs-multiple"
  | "collinearity-instability"
  | "residual-patterns"
  | "linear-vs-quadratic"
  | "model-comparison"
  | "overfitting";

export interface Phase17Figure {
  id: Phase17FigureId;
  title: string;
  caption: string;
}

export interface Phase17Interactive {
  id: Phase17InteractiveId;
  title: string;
  description: string;
  steps: string[];
}

export interface Phase17LessonContent {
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
  figures: Phase17Figure[];
  interactive: Phase17Interactive;
  analysis: {
    observations: string[];
    cautions: string[];
  };
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE17_STAGE_TITLE = "阶段 9：统计推断与回归分析（86—90 课：回归建模与诊断）";

export const PHASE17_LESSON_IDS = [86, 87, 88, 89, 90] as const;

export const PHASE17_TOC: Phase02TocItem[] = [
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

export const PHASE17_RELATION: { id: number; question: string; hint: string }[] = [
  {
    id: 86,
    question: "能否根据生产时间预测产量？",
    hint: "一个自变量：$\\hat y=b_0+b_1x$，斜率 = x 每增加 1，预测值平均改变多少；只在观测范围附近预测。",
  },
  {
    id: 87,
    question: "最佳拟合直线是怎么算出来的？",
    hint: "最小化 $\\mathrm{SSE}=\\sum(y_i-\\hat y_i)^2$：$b_1=S_{xy}/S_{xx}$，$b_0=\\bar y-b_1\\bar x$。",
  },
  {
    id: 88,
    question: "多个因素如何共同影响销售？",
    hint: "$\\hat y=b_0+b_1x_1+\\dots+b_kx_k$，用 QR 分解求 $\\min\\|Y-X\\beta\\|^2$；系数是“其他变量不变”时的条件关联。",
  },
  {
    id: 89,
    question: "模型的预测误差是否合理？",
    hint: "画残差图：无规律才好；弯曲 → 非线性，喇叭 → 异方差，离群点 → 看 Cook 距离。",
  },
  {
    id: 90,
    question: "如何完成一份完整的统计建模分析？",
    hint: "描述 → 相关 → 建模 → 检验 → 诊断 → 验证 → 预测 → 报告，每一步都要回到业务问题。",
  },
];

/** 下一段入口（第 91 课） */
export const PHASE17_NEXT = { id: 91, title: "第十阶段：高级概率与综合应用" };
