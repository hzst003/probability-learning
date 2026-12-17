/**
 * 「连续型随机变量与概率密度」（第 31—35 课：连续型随机变量、概率密度、密度曲线与面积、均匀分布、指数分布）课程内容类型。
 * 复用 phase02 / phase03 / phase04 / phase05 已有的内容结构，只补充本阶段新增的字段。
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

export type Phase06InteractiveId =
  | "weightLab"
  | "densityLab"
  | "areaCalculator"
  | "busLab"
  | "exponentialLab";

export type Phase06FigureId =
  | "discrete-continuous"
  | "point-zero"
  | "density-vs-probability"
  | "area-probability"
  | "uniform-rectangle"
  | "exponential-curve"
  | "memoryless";

export interface Phase06Figure {
  id: Phase06FigureId;
  title: string;
  caption: string;
}

export interface Phase06Interactive {
  id: Phase06InteractiveId;
  title: string;
  description: string;
}

/** 个别课程可以改写小节标题 */
export interface Phase06SectionTitles {
  data?: string;
  concepts?: string;
  basics?: string;
  formula?: string;
  cases?: string;
}

export interface Phase06LessonContent {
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
    figure: Phase06FigureId;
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
  figures: Phase06Figure[];
  /** 8. 互动实验 */
  interactives: Phase06Interactive[];
  /** 9. 现实生产应用 */
  cases: Phase02Case[];
  /** 10. 课堂练习 */
  exercises: Phase03QuizQuestion[];
  /** 11. 本课总结 */
  summary: Phase02Summary;
  /** 12. 下一课预告 */
  next: Phase04NextLesson;
  titles?: Phase06SectionTitles;
}

export const PHASE06_STAGE_TITLE = "阶段四：连续型随机变量与概率密度（31—35 课）";

export const PHASE06_LESSON_IDS = [31, 32, 33, 34, 35] as const;

export const PHASE06_TOC: Phase02TocItem[] = [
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

/** 第 31—35 课各自解决的问题（课程知识导航） */
export const PHASE06_RELATION: { id: number; question: string; hint: string }[] = [
  { id: 31, question: "什么是连续型随机变量？", hint: "产品重量可以取区间内任意值，单个点的概率为 0。" },
  { id: 32, question: "如何描述连续型随机变量？", hint: "用概率密度函数 f(x)：非负，总面积为 1。" },
  { id: 33, question: "如何通过面积计算概率？", hint: "区间概率 = 密度曲线在 [a, b] 之间的面积。" },
  { id: 34, question: "密度保持恒定的均匀分布", hint: "公交车等待时间：矩形面积就是概率。" },
  { id: 35, question: "等待时间的指数分布", hint: "设备还能运行多久：恒定故障率下的无记忆性。" },
];

/** 下一阶段预告（第 36—40 课） */
export const PHASE06_UPCOMING: { id: number; title: string }[] = [
  { id: 36, title: "正态分布" },
  { id: 37, title: "标准正态分布" },
  { id: 38, title: "正态分布区间概率" },
  { id: 39, title: "分位数与百分位" },
  { id: 40, title: "常见连续分布比较" },
];
