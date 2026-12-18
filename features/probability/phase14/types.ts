/**
 * 「数理统计基础」前半段（第 71—75 课）课程内容类型。
 * 统一 11 个教学步骤 + 课程标题 + 上一课 / 下一课导航。
 */
import type {
  Phase02Formula,
  Phase02KnowledgeBlock,
  Phase02Summary,
  Phase02TocItem,
} from "../phase02/types";
import type { Phase03DataTable, Phase03Derivation, Phase03QuizQuestion } from "../phase03/types";
import type { Phase04NextLesson } from "../phase04/types";

export type Phase14InteractiveId =
  | "populationSampleLab"
  | "samplingMethodsLab"
  | "sampleStatisticsLab"
  | "samplingDistributionLab"
  | "parameterEstimationLab";

export type Phase14FigureId =
  | "population-vs-sample"
  | "sample-size-error"
  | "srs-grid"
  | "systematic-interval"
  | "stratified-allocation"
  | "cluster-batches"
  | "deviation-squares"
  | "n-minus-1-bias"
  | "population-vs-sampling-dist"
  | "se-vs-n"
  | "repeated-estimates"
  | "estimate-error-vs-n";

export interface Phase14Figure {
  id: Phase14FigureId;
  title: string;
  caption: string;
}

export interface Phase14Interactive {
  id: Phase14InteractiveId;
  title: string;
  description: string;
  /** 操作步骤提示 */
  steps: string[];
}

export interface Phase14LessonContent {
  id: number;
  title: string;
  english: string;
  question: string;
  /** 现实生产问题 */
  intro: {
    scenario: string;
    question: string;
    thinking: string[];
    reveal: string;
  };
  /** 本课学习目标 */
  goals: string[];
  /** 生活化概念讲解 */
  knowledge: Phase02KnowledgeBlock[];
  /** 数学公式 */
  formulas: Phase02Formula[];
  /** 逐步推导 */
  derivations: Phase03Derivation[];
  /** 数字计算案例 */
  data: {
    tables: Phase03DataTable[];
    observations: string[];
  };
  /** 可视化实验（由真实计算生成的图） */
  figures: Phase14Figure[];
  /** 交互操作区 */
  interactive: Phase14Interactive;
  /** 结果分析 */
  analysis: {
    observations: string[];
    cautions: string[];
  };
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE14_STAGE_TITLE = "阶段 8：数理统计基础（71—75 课：从样本认识总体）";

export const PHASE14_LESSON_IDS = [71, 72, 73, 74, 75] as const;

export const PHASE14_TOC: Phase02TocItem[] = [
  { id: "scenario", label: "1 现实生产问题" },
  { id: "goals", label: "2 学习目标" },
  { id: "knowledge", label: "3 概念讲解" },
  { id: "formula", label: "4 数学公式" },
  { id: "derivation", label: "5 逐步推导" },
  { id: "data", label: "6 计算案例" },
  { id: "figures", label: "7 可视化实验" },
  { id: "interactive", label: "8 交互操作区" },
  { id: "analysis", label: "9 结果分析" },
  { id: "exercises", label: "10 练习题" },
  { id: "summary", label: "11 本课总结" },
];

export const PHASE14_RELATION: { id: number; question: string; hint: string }[] = [
  {
    id: 71,
    question: "无法检测全部产品怎么办？",
    hint: "总体容量 $N$、样本容量 $n$；用样本统计量推断总体参数。",
  },
  {
    id: 72,
    question: "如何抽取有代表性的样本？",
    hint: "简单随机、系统、分层、整群；分层按比例 $n_h=n\\cdot N_h/N$。",
  },
  {
    id: 73,
    question: "如何估计生产线质量？",
    hint: "$\\bar x=\\sum x_i/n$，$s^2=\\sum(x_i-\\bar x)^2/(n-1)$。",
  },
  {
    id: 74,
    question: "样本统计量为什么会变化？",
    hint: "重复抽样得到 $\\bar X$ 的抽样分布，$\\mathrm{SE}=\\sigma/\\sqrt n$。",
  },
  {
    id: 75,
    question: "如何估计总体平均尺寸？",
    hint: "点估计 $\\hat\\mu=\\bar x$；误差随 $n$ 增大而变小但不为零。",
  },
];

/** 下一段入口（第 76 课） */
export const PHASE14_NEXT = { id: 76, title: "点估计" };
