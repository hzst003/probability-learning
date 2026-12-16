/**
 * 「四种离散分布」（第 26—30 课：二项、几何、超几何、泊松、综合比较）课程内容类型。
 * 复用 phase02 / phase03 / phase04 已有的内容结构，只补充本阶段新增的字段。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 *
 * 12 步教学顺序（页面按此顺序渲染，先提出真实问题，再引入数学知识）：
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

export type Phase05InteractiveId =
  | "binomialLab"
  | "geometricLab"
  | "hypergeomLab"
  | "poissonLab"
  | "distributionPicker"
  | "distributionArena";

export type Phase05FigureId =
  | "binomial-shapes"
  | "geometric-waiting"
  | "hyper-vs-binomial"
  | "poisson-shapes"
  | "model-map";

export interface Phase05Figure {
  id: Phase05FigureId;
  title: string;
  caption: string;
}

export interface Phase05Interactive {
  id: Phase05InteractiveId;
  title: string;
  description: string;
}

/** 个别课程可以改写小节标题（例如第 30 课的“建立概率模型”改成“四个生产场景”） */
export interface Phase05SectionTitles {
  data?: string;
  concepts?: string;
  basics?: string;
  formula?: string;
  cases?: string;
}

export interface Phase05LessonContent {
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
    figure: Phase05FigureId;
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
  figures: Phase05Figure[];
  /** 8. 互动实验（第 30 课有两个） */
  interactives: Phase05Interactive[];
  /** 9. 现实生产应用 */
  cases: Phase02Case[];
  /** 10. 课堂练习 */
  exercises: Phase03QuizQuestion[];
  /** 11. 本课总结 */
  summary: Phase02Summary;
  /** 12. 下一课预告 */
  next: Phase04NextLesson;
  titles?: Phase05SectionTitles;
}

export const PHASE05_STAGE_TITLE = "阶段三：随机变量与离散分布（26—30 课：四种离散分布）";

export const PHASE05_LESSON_IDS = [26, 27, 28, 29, 30] as const;

export const PHASE05_TOC: Phase02TocItem[] = [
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

/** 第 26—30 课各自解决的问题（课程关系导航） */
export const PHASE05_RELATION: { id: number; question: string }[] = [
  { id: 26, question: "固定次数的独立试验，成功了多少次？" },
  { id: 27, question: "要试多少次才第一次成功？" },
  { id: 28, question: "不放回抽样时，抽到多少件目标产品？" },
  { id: 29, question: "固定时间内，事件发生了多少次？" },
  { id: 30, question: "面对一个真实问题，该选哪种分布？" },
];
