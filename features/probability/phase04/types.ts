/**
 * 「随机变量与离散分布」（第 21—25 课）课程内容类型。
 * 复用 phase02 / phase03 已有的内容结构，只补充本阶段新增的字段。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 *
 * 12 步教学顺序（页面按此顺序渲染）：
 * 1 现实生活问题  2 提出需要解决的问题  3 观察实际数据  4 引入数学概念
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
import type {
  Phase03DataTable,
  Phase03Derivation,
  Phase03QuizQuestion,
} from "../phase03/types";

export type Phase04InteractiveId =
  | "salesSimulator"
  | "faultSimulator"
  | "distributionLab"
  | "cdfExplorer"
  | "qualitySimulator";

export type Phase04FigureId =
  | "sales-days"
  | "random-mapping"
  | "fault-days"
  | "discrete-continuous"
  | "pmf-bar"
  | "prob-total-bar"
  | "pmf-vs-cdf"
  | "bernoulli-bars"
  | "variance-curve";

export interface Phase04Figure {
  id: Phase04FigureId;
  title: string;
  caption: string;
}

export interface Phase04NextLesson {
  /** 下一课的标题（用于预告卡片） */
  title: string;
  /** 为什么学完本课就要学下一课 */
  reason: string;
  /** 下一课将解决的问题 */
  questions: string[];
}

export interface Phase04LessonContent {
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
    figure: Phase04FigureId;
  };
  /** 4. 引入数学概念 */
  concepts: Phase02KnowledgeBlock[];
  /** 5. 从零基础解释 */
  basics: Phase02KnowledgeBlock[];
  comparison?: Phase02Comparison;
  /** 6. 数学公式推导 */
  derivations: Phase03Derivation[];
  formulas: Phase02Formula[];
  /** 7. 图表可视化 */
  figures: Phase04Figure[];
  /** 8. 互动实验 */
  interactive: {
    id: Phase04InteractiveId;
    title: string;
    description: string;
  };
  /** 9. 现实生产应用 */
  cases: Phase02Case[];
  /** 10. 课堂练习 */
  exercises: Phase03QuizQuestion[];
  /** 11. 本课总结 */
  summary: Phase02Summary;
  /** 12. 下一课预告 */
  next: Phase04NextLesson;
}

export const PHASE04_STAGE_TITLE = "阶段三：随机变量与离散分布（21—25 课）";

export const PHASE04_LESSON_IDS = [21, 22, 23, 24, 25] as const;

export const PHASE04_TOC: Phase02TocItem[] = [
  { id: "intro", label: "1 现实生活问题" },
  { id: "problems", label: "2 需要解决的问题" },
  { id: "data", label: "3 观察实际数据" },
  { id: "concepts", label: "4 引入数学概念" },
  { id: "basics", label: "5 从零基础解释" },
  { id: "formula", label: "6 公式推导" },
  { id: "figures", label: "7 图表可视化" },
  { id: "interactive", label: "8 互动实验" },
  { id: "cases", label: "9 现实生产应用" },
  { id: "exercises", label: "10 课堂练习" },
  { id: "summary", label: "11 本课总结" },
  { id: "next", label: "12 下一课预告" },
  { id: "relation", label: "课程关系导航" },
];

/** 页面底部“课程关系导航”：每一课解决的问题（第 10 节“课程之间的关联”） */
export const PHASE04_RELATION: { id: number; question: string }[] = [
  { id: 21, question: "随机变量是什么？" },
  { id: 22, question: "随机变量有哪些类型？" },
  { id: 23, question: "每个取值对应多少概率？" },
  { id: 24, question: "累计概率如何计算？" },
  { id: 25, question: "只有两种结果时如何建立概率模型？" },
];

/** 下一阶段预告（第 26—30 课） */
export const PHASE04_UPCOMING: { id: number; title: string }[] = [
  { id: 26, title: "二项分布" },
  { id: 27, title: "几何分布" },
  { id: 28, title: "超几何分布" },
  { id: 29, title: "泊松分布" },
  { id: 30, title: "离散分布综合比较" },
];
