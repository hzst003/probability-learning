/**
 * 「数理统计基础」后半段（第 76—80 课：参数估计与假设检验）课程内容类型。
 * 与第 71—75 课保持同样的 11 个教学步骤 + 课程标题 + 上一课 / 下一课导航。
 */
import type {
  Phase02Formula,
  Phase02KnowledgeBlock,
  Phase02Summary,
  Phase02TocItem,
} from "../phase02/types";
import type { Phase03DataTable, Phase03Derivation, Phase03QuizQuestion } from "../phase03/types";
import type { Phase04NextLesson } from "../phase04/types";

export type Phase15InteractiveId =
  | "pointEstimationLab"
  | "intervalEstimationLab"
  | "confidenceIntervalLab"
  | "hypothesisTestingLab"
  | "pValueLab";

export type Phase15FigureId =
  | "estimator-comparison"
  | "estimate-histogram"
  | "z-vs-t-critical"
  | "width-vs-n"
  | "coverage-50"
  | "coverage-by-level"
  | "rejection-region"
  | "power-curve"
  | "p-value-tail"
  | "p-vs-n";

export interface Phase15Figure {
  id: Phase15FigureId;
  title: string;
  caption: string;
}

export interface Phase15Interactive {
  id: Phase15InteractiveId;
  title: string;
  description: string;
  steps: string[];
}

export interface Phase15LessonContent {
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
  figures: Phase15Figure[];
  interactive: Phase15Interactive;
  analysis: {
    observations: string[];
    cautions: string[];
  };
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE15_STAGE_TITLE = "阶段 8：数理统计基础（76—80 课：参数估计与假设检验）";

export const PHASE15_LESSON_IDS = [76, 77, 78, 79, 80] as const;

export const PHASE15_TOC: Phase02TocItem[] = [
  { id: "scenario", label: "1 现实生产问题" },
  { id: "goals", label: "2 学习目标" },
  { id: "knowledge", label: "3 基础概念" },
  { id: "formula", label: "4 公式讲解" },
  { id: "derivation", label: "5 逐步推导" },
  { id: "data", label: "6 数字计算案例" },
  { id: "figures", label: "7 动态可视化" },
  { id: "interactive", label: "8 交互实验" },
  { id: "analysis", label: "9 实验结果分析" },
  { id: "exercises", label: "10 练习题" },
  { id: "summary", label: "11 本课总结" },
];

export const PHASE15_RELATION: { id: number; question: string; hint: string }[] = [
  {
    id: 76,
    question: "如何用样本估计总体参数？",
    hint: "$\\hat\\mu=\\bar x$，$\\hat\\sigma^2=s^2$；估计值不保证等于真实参数。",
  },
  {
    id: 77,
    question: "如何给出平均尺寸的可信范围？",
    hint: "$\\bar x\\pm z_{\\alpha/2}\\sigma/\\sqrt n$ 或 $\\bar x\\pm t_{\\alpha/2,n-1}s/\\sqrt n$。",
  },
  {
    id: 78,
    question: "95% 置信水平是什么意思？",
    hint: "方法层面的长期覆盖率：重复抽样，约 95% 的区间覆盖真实 $\\mu$。",
  },
  {
    id: 79,
    question: "新生产工艺是否更好？",
    hint: "$H_0:\\mu=\\mu_0$；$z=(\\bar x-\\mu_0)/(\\sigma/\\sqrt n)$；控制第一类错误 $\\alpha$。",
  },
  {
    id: 80,
    question: "观察到的差异是否显著？",
    hint: "$P\\le\\alpha$ 拒绝 $H_0$；P 值不是 $H_0$ 为真的概率。",
  },
];

/** 下一段入口（第 81 课） */
export const PHASE15_NEXT = { id: 81, title: "单样本假设检验" };
