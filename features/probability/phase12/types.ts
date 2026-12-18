/**
 * 「大数定律与中心极限定理」前半段（第 61—65 课）课程内容类型。
 * 复用 phase02 / phase03 / phase04 已有的内容结构。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 *
 * 12 步教学顺序：
 * 1 现实场景  2 实际问题  3 具体数据  4 数学问题分析  5 零基础概念  6 公式推导
 * 7 代入计算  8 图表展示  9 互动实验  10 现实应用  11 课堂练习  12 总结与下一课
 */
import type {
  Phase02Case,
  Phase02Formula,
  Phase02KnowledgeBlock,
  Phase02Summary,
  Phase02TocItem,
} from "../phase02/types";
import type { Phase03DataTable, Phase03Derivation, Phase03QuizQuestion } from "../phase03/types";
import type { Phase04NextLesson } from "../phase04/types";

export type Phase12InteractiveId =
  | "coinTossLab"
  | "convergenceLab"
  | "chebyshevLab"
  | "iidSamplingLab"
  | "sampleMeanLab";

export type Phase12FigureId =
  | "frequency-vs-n"
  | "lln-intuition"
  | "convergence-prob"
  | "epsilon-band"
  | "chebyshev-bound"
  | "tail-compare"
  | "iid-vs-drift"
  | "batch-means"
  | "sample-mean-hist"
  | "se-vs-n";

export interface Phase12Figure {
  id: Phase12FigureId;
  title: string;
  caption: string;
}

export interface Phase12Interactive {
  id: Phase12InteractiveId;
  title: string;
  description: string;
}

export interface Phase12LessonContent {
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
  analysis: {
    problems: string[];
    reasons: string[];
  };
  data: {
    tables: Phase03DataTable[];
    observations: string[];
  };
  knowledge: Phase02KnowledgeBlock[];
  derivations: Phase03Derivation[];
  formulas: Phase02Formula[];
  figures: Phase12Figure[];
  interactive: Phase12Interactive;
  cases: Phase02Case[];
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE12_STAGE_TITLE = "阶段 7：大数定律与中心极限定理（61—65 课：大数定律与样本均值）";

export const PHASE12_LESSON_IDS = [61, 62, 63, 64, 65] as const;

export const PHASE12_TOC: Phase02TocItem[] = [
  { id: "scenario", label: "1 现实场景" },
  { id: "question", label: "2 实际问题" },
  { id: "data", label: "3 具体数据" },
  { id: "analysis", label: "4 数学问题" },
  { id: "knowledge", label: "5 概念讲解" },
  { id: "derivation", label: "6 公式推导" },
  { id: "formula", label: "7 代入计算" },
  { id: "figures", label: "8 图表展示" },
  { id: "interactive", label: "9 互动实验" },
  { id: "cases", label: "10 现实应用" },
  { id: "exercises", label: "11 课堂练习" },
  { id: "summary", label: "12 总结与下一课" },
];

/** 第 61—65 课的知识链 */
export const PHASE12_RELATION: { id: number; question: string; hint: string }[] = [
  { id: 61, question: "抛硬币次数增加会发生什么？", hint: "大数定律：$\\bar X_n\\to\\mu$（依概率）；频率稳定到理论概率。" },
  { id: 62, question: "频率为什么逐渐稳定？", hint: "依概率收敛：$P(|\\bar X_n-\\mu|\\ge\\varepsilon)\\to 0$。" },
  { id: 63, question: "如何估计数据偏离的概率？", hint: "切比雪夫：$P(|X-\\mu|\\ge a)\\le\\sigma^2/a^2$，不依赖具体分布。" },
  { id: 64, question: "大量产品如何看作同类样本？", hint: "IID：独立 + 同分布；漂移场景会破坏同分布。" },
  { id: 65, question: "100 件产品的平均尺寸", hint: "$E(\\bar X)=\\mu$，$\\mathrm{Var}(\\bar X)=\\sigma^2/n$；标准误 $\\sigma/\\sqrt n$。" },
];

/** 下一小节入口（第 66 课） */
export const PHASE12_NEXT = { id: 66, title: "中心极限定理" };
