/**
 * 「二维随机变量与联合分布」（第 51—55 课）课程内容类型。
 * 复用 phase02 / phase03 / phase04 已有的内容结构。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 *
 * 12 步教学顺序（先讲真实问题，再讲数学知识）：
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

export type Phase10InteractiveId =
  | "salesSimulator"
  | "faultJointLab"
  | "regionSelector"
  | "marginalLab"
  | "conditionalLab";

export type Phase10FigureId =
  | "week-scatter"
  | "profit-bars"
  | "fault-heatmap"
  | "fault-bars"
  | "region-plane"
  | "cdf-steps"
  | "margin-sums"
  | "marginal-bars"
  | "conditional-rows"
  | "cond-vs-marginal";

export interface Phase10Figure {
  id: Phase10FigureId;
  title: string;
  caption: string;
}

export interface Phase10Interactive {
  id: Phase10InteractiveId;
  title: string;
  description: string;
}

export interface Phase10LessonContent {
  id: number;
  title: string;
  english: string;
  /** 副标题：本课要回答的现实问题 */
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
  figures: Phase10Figure[];
  interactive: Phase10Interactive;
  cases: Phase02Case[];
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE10_STAGE_TITLE = "阶段 6：二维随机变量（51—55 课：二维随机变量与联合分布）";

export const PHASE10_LESSON_IDS = [51, 52, 53, 54, 55] as const;

export const PHASE10_TOC: Phase02TocItem[] = [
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

/** 第 51—55 课的知识链 */
export const PHASE10_RELATION: { id: number; question: string; hint: string }[] = [
  { id: 51, question: "商品销量与利润", hint: "$(X,Y)$ 是一对数；在平面上，一天对应一个点。" },
  { id: 52, question: "两台设备同时出现故障", hint: "$P(X=x,Y=y)$：两个条件同时成立的概率，所有格子相加为 1。" },
  { id: 53, question: "两个变量同时不超过指定值", hint: "$F(x,y)=P(X\\leq x,Y\\leq y)$：把同时满足两个条件的点的概率相加。" },
  { id: 54, question: "单独分析销售数量", hint: "$P(X=x)=\\sum_y P(X=x,Y=y)$：按行或按列求和，得到边缘分布。" },
  { id: 55, question: "已知销量后分析利润", hint: "$P(Y=y\\mid X=x)=\\dfrac{P(X=x,Y=y)}{P(X=x)}$：联合概率除以条件事件概率。" },
];

/** 下一课入口（第 56 课） */
export const PHASE10_NEXT = { id: 56, title: "二维连续型随机变量" };
