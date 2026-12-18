/**
 * 「大数定律与中心极限定理」后半段（第 66—70 课）课程内容类型。
 * 12 步教学顺序与 phase12 一致。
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

export type Phase13InteractiveId =
  | "centralLimitLab"
  | "sampleSizeLab"
  | "binomialNormalLab"
  | "monteCarloLab"
  | "probabilityConvergenceLab";

export type Phase13FigureId =
  | "clt-skew-to-bell"
  | "clt-se-shrink"
  | "n-vs-se"
  | "four-n-compare"
  | "binom-vs-normal"
  | "continuity-correction"
  | "pi-dartboard"
  | "mc-error-vs-n"
  | "lln-path"
  | "clt-vs-lln";

export interface Phase13Figure {
  id: Phase13FigureId;
  title: string;
  caption: string;
}

export interface Phase13Interactive {
  id: Phase13InteractiveId;
  title: string;
  description: string;
}

export interface Phase13LessonContent {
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
  figures: Phase13Figure[];
  interactive: Phase13Interactive;
  cases: Phase02Case[];
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE13_STAGE_TITLE =
  "阶段 7：大数定律与中心极限定理（66—70 课：中心极限定理与随机模拟）";

export const PHASE13_LESSON_IDS = [66, 67, 68, 69, 70] as const;

export const PHASE13_TOC: Phase02TocItem[] = [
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

export const PHASE13_RELATION: { id: number; question: string; hint: string }[] = [
  {
    id: 66,
    question: "样本均值为何趋向正态？",
    hint: "CLT：$(\\bar X-\\mu)/(\\sigma/\\sqrt n)\\approx N(0,1)$；原始分布可偏斜。",
  },
  {
    id: 67,
    question: "10 个样本和 1000 个有何区别？",
    hint: "标准误 $\\mathrm{SE}=\\sigma/\\sqrt n$；n 越大，抽样分布越窄。",
  },
  {
    id: 68,
    question: "大批量合格数量如何近似？",
    hint: "$X\\sim B(n,p)\\approx N(np,np(1-p))$；用连续性修正。",
  },
  {
    id: 69,
    question: "复杂概率如何用计算机估计？",
    hint: "蒙特卡洛：$\\hat P=M/N$，$\\mathrm{SE}=\\sqrt{\\hat P(1-\\hat P)/N}$。",
  },
  {
    id: 70,
    question: "大规模随机实验有何规律？",
    hint: "综合：LLN + CLT + 正态近似 + 蒙特卡洛。",
  },
];

/** 下一阶段入口（第 71 课） */
export const PHASE13_NEXT = { id: 71, title: "总体与样本" };
