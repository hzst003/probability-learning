/**
 * 「随机变量的数字特征与综合应用」（第 46—50 课）课程内容类型。
 * 复用 phase02 / phase03 / phase04 已有的内容结构，只补充本阶段新增的字段。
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

export type Phase09InteractiveId =
  | "expectationLab"
  | "varianceErrorLab"
  | "covarianceLab"
  | "correlationLab"
  | "planDecisionLab";

export type Phase09FigureId =
  | "joint-expectation"
  | "linear-terms"
  | "shift-invariant"
  | "scale-variance"
  | "cov-effect"
  | "sign-quadrants"
  | "product-bars"
  | "zero-cov-nonlinear"
  | "unit-scale"
  | "rho-gallery"
  | "confounder"
  | "var-vs-rho"
  | "naive-vs-true";

export interface Phase09Figure {
  id: Phase09FigureId;
  title: string;
  caption: string;
}

export interface Phase09Interactive {
  id: Phase09InteractiveId;
  title: string;
  description: string;
}

export interface Phase09WorkbookStep {
  text: string;
  tex?: string[];
}

export type Phase09WorkbookCheck =
  | { kind: "number"; label: string; expected: number; tolerance: number; unit?: string; display: string }
  | { kind: "choice"; label: string; options: string[]; correctIndex: number; display: string };

/** 第 50 课综合练习册中的一道题 */
export interface Phase09WorkbookProblem {
  id: string;
  title: string;
  level: "basic" | "application" | "comprehensive";
  /** 题目 */
  question: string;
  /** 背景 */
  background: string;
  /** 数据 */
  data: Phase03DataTable[];
  /** 操作提示 */
  hints: string[];
  /** 分步计算 */
  steps: Phase09WorkbookStep[];
  /** 答案校验 */
  check: Phase09WorkbookCheck;
  /** 最终答案（文字） */
  answer: string;
  /** 答案解析 */
  explanation: string[];
}

export interface Phase09LessonContent {
  id: number;
  title: string;
  english: string;
  /** 副标题：本课要回答的现实问题 */
  question: string;
  /** 1. 现实场景  2. 实际问题 */
  intro: {
    scenario: string;
    question: string;
    thinking: string[];
    reveal: string;
  };
  /** 4. 分析数据背后的数学问题 */
  analysis: {
    problems: string[];
    reasons: string[];
  };
  /** 3. 具体数据 */
  data: {
    tables: Phase03DataTable[];
    observations: string[];
  };
  /** 5. 零基础概念 */
  knowledge: Phase02KnowledgeBlock[];
  /** 6. 逐步推导 */
  derivations: Phase03Derivation[];
  /** 7. 代入实际数据计算（公式卡片 + 代入过程） */
  formulas: Phase02Formula[];
  /** 8. 图表 */
  figures: Phase09Figure[];
  /** 9. 互动实验 */
  interactive: Phase09Interactive;
  /** 10. 现实应用 */
  cases: Phase02Case[];
  /** 11. 课堂练习（3 题，由易到难；第 50 课改用 5 题综合练习册） */
  exercises: Phase03QuizQuestion[];
  workbook?: boolean;
  /** 12. 本课总结与下一课 */
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE09_STAGE_TITLE = "阶段 05（后半）：随机变量的数字特征与综合应用（46—50 课）";

export const PHASE09_LESSON_IDS = [46, 47, 48, 49, 50] as const;

export const PHASE09_TOC: Phase02TocItem[] = [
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

/** 第 46—50 课的知识链：每一课解决的问题 */
export const PHASE09_RELATION: { id: number; question: string; hint: string }[] = [
  { id: 46, question: "多项销售收入如何计算？", hint: "$E(aX+bY+c)=aE(X)+bE(Y)+c$，期望相加不要求独立。" },
  { id: 47, question: "多种随机因素如何影响波动？", hint: "$Var(X+Y)=Var(X)+Var(Y)+2Cov(X,Y)$，方差相加要考虑协方差。" },
  { id: 48, question: "两种商品销量是否一起变化？", hint: "协方差 = 偏差乘积的平均，描述两个变量共同变化的方向。" },
  { id: 49, question: "两台设备的产量相关性", hint: "$\\rho=\\dfrac{Cov(X,Y)}{\\sigma_X\\sigma_Y}$，把协方差标准化到 $[-1,1]$。" },
  { id: 50, question: "如何选择更稳定的生产方案？", hint: "综合期望、方差、协方差、相关系数，公开透明地比较方案。" },
];

/** 下一阶段入口（第 51 课起：二维随机变量） */
export const PHASE09_NEXT_STAGE = { id: 51, title: "二维随机变量" };
