/**
 * 「正态分布与常见连续分布」（第 36—40 课：正态分布、标准正态分布、正态分布区间概率、分位数与百分位、常见连续分布比较）课程内容类型。
 * 复用 phase02 / phase03 / phase04 / phase06 已有的内容结构，只补充本阶段新增的字段。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 *
 * 12 步教学顺序（先提出真实问题，再引入数学知识）：
 * 1 现实生活问题  2 提出需要解决的问题  3 观察实际数据  4 建立概率模型
 * 5 从零基础解释  6 数学公式推导  7 图表可视化  8 互动实验
 * 9 现实生产应用  10 课堂练习  11 本课总结  12 下一课预告
 */
import type {
  Phase02Case,
  Phase02Comparison,
  Phase02Formula,
  Phase02KnowledgeBlock,
  Phase02Summary,
  Phase02TocItem,
} from "../phase02/types";
import type { Phase03DataTable, Phase03Derivation, Phase03QuizQuestion } from "../phase03/types";
import type { Phase04NextLesson } from "../phase04/types";

export type Phase07InteractiveId =
  | "normalLab"
  | "empiricalRule"
  | "standardizeLab"
  | "intervalLab"
  | "quantileLab"
  | "distributionPicker"
  | "distributionCompare";

export type Phase07FigureId =
  | "weight-histogram"
  | "bell-build"
  | "mu-sigma-compare"
  | "z-ruler"
  | "standardize-steps"
  | "interval-two-axes"
  | "pass-vs-sigma"
  | "top-five-percent"
  | "cdf-quantile"
  | "quartiles"
  | "three-shapes"
  | "mean-median"
  | "decision-flow";

export interface Phase07Figure {
  id: Phase07FigureId;
  title: string;
  caption: string;
}

export interface Phase07Interactive {
  id: Phase07InteractiveId;
  title: string;
  description: string;
}

/** 个别课程可以改写小节标题 */
export interface Phase07SectionTitles {
  data?: string;
  concepts?: string;
  basics?: string;
  formula?: string;
  cases?: string;
}

export interface Phase07LessonContent {
  id: number;
  title: string;
  english: string;
  /** 本课核心问题（显示在标题卡片中） */
  question: string;
  /** 1. 现实生活问题 */
  intro: {
    scenario: string;
    thinking: string[];
    reveal: string;
  };
  /** 2. 提出需要解决的问题 */
  problems: string[];
  /** 3. 观察实际数据 */
  data: {
    tables: Phase03DataTable[];
    analysis: string[];
    figure: Phase07FigureId;
  };
  /** 4. 建立概率模型 */
  concepts: Phase02KnowledgeBlock[];
  /** 5. 从零基础解释 */
  basics: Phase02KnowledgeBlock[];
  comparison?: Phase02Comparison;
  /** 6. 数学公式推导 */
  derivations: Phase03Derivation[];
  formulas: Phase02Formula[];
  /** 7. 图表可视化 */
  figures: Phase07Figure[];
  /** 8. 互动实验 */
  interactives: Phase07Interactive[];
  /** 9. 现实生产应用 */
  cases: Phase02Case[];
  /** 10. 课堂练习 */
  exercises: Phase03QuizQuestion[];
  /** 11. 本课总结 */
  summary: Phase02Summary;
  /** 12. 下一课预告 */
  next: Phase04NextLesson;
  titles?: Phase07SectionTitles;
}

export const PHASE07_STAGE_TITLE = "阶段四（续）：正态分布与连续分布（36—40 课）";

export const PHASE07_LESSON_IDS = [36, 37, 38, 39, 40] as const;

export const PHASE07_TOC: Phase02TocItem[] = [
  { id: "intro", label: "1 现实生活问题" },
  { id: "problems", label: "2 需要解决的问题" },
  { id: "data", label: "3 观察实际数据" },
  { id: "concepts", label: "4 建立概率模型" },
  { id: "basics", label: "5 从零基础解释" },
  { id: "formula", label: "6 公式推导" },
  { id: "figures", label: "7 图表可视化" },
  { id: "interactive", label: "8 互动实验" },
  { id: "cases", label: "9 现实生产应用" },
  { id: "exercises", label: "10 课堂练习" },
  { id: "summary", label: "11 本课总结" },
  { id: "next", label: "12 下一课预告" },
];

/** 第 36—40 课各自解决的问题（课程知识导航） */
export const PHASE07_RELATION: { id: number; question: string; hint: string }[] = [
  { id: 36, question: "正态分布是什么？", hint: "产品加工误差为什么呈现钟形曲线：μ 决定位置，σ 决定宽窄。" },
  { id: 37, question: "如何把不同数据转换到统一尺度？", hint: "标准化 Z=(X−μ)/σ，把任意正态分布变成 N(0,1)。" },
  { id: 38, question: "如何计算产品合格率？", hint: "区间概率 = 曲线下面积，用标准化和 Φ(z) 计算。" },
  { id: 39, question: "如何确定某个百分位的数值？", hint: "分位数是分布函数的反函数：x_p=μ+σ·z_p。" },
  { id: 40, question: "不同连续分布应该如何选择？", hint: "按取值范围、曲线形状和现实条件，在正态、均匀、指数之间判断。" },
];

/** 下一阶段预告（第 41—45 课：二维随机变量） */
export const PHASE07_UPCOMING: { id: number; title: string }[] = [
  { id: 41, title: "二维随机变量" },
  { id: 42, title: "联合概率分布" },
  { id: 43, title: "边缘分布" },
  { id: 44, title: "条件分布" },
  { id: 45, title: "两个随机变量的独立性" },
];
