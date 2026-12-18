/**
 * 「二维连续型随机变量与生产质量」（第 56—60 课）课程内容类型。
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

export type Phase11InteractiveId =
  | "scatterMeasureLab"
  | "jointDensityLab"
  | "doubleIntegralLab"
  | "independenceLab"
  | "covarianceLab2d";

export type Phase11FigureId =
  | "product-scatter"
  | "1d-to-2d"
  | "density-heatmap"
  | "density-surface"
  | "pass-region"
  | "integral-volume"
  | "indep-scatter"
  | "shared-scatter"
  | "mean-lines"
  | "corr-compare";

export interface Phase11Figure {
  id: Phase11FigureId;
  title: string;
  caption: string;
}

export interface Phase11Interactive {
  id: Phase11InteractiveId;
  title: string;
  description: string;
}

export interface Phase11LessonContent {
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
  figures: Phase11Figure[];
  interactive: Phase11Interactive;
  cases: Phase02Case[];
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

export const PHASE11_STAGE_TITLE = "阶段 6：二维随机变量（56—60 课：连续二维与生产质量）";

export const PHASE11_LESSON_IDS = [56, 57, 58, 59, 60] as const;

export const PHASE11_TOC: Phase02TocItem[] = [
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

/** 第 56—60 课的知识链 */
export const PHASE11_RELATION: { id: number; question: string; hint: string }[] = [
  { id: 56, question: "长度与宽度同时变化", hint: "$(X,Y)$ 是平面上的连续随机点；每件产品对应一个坐标。" },
  { id: 57, question: "两个尺寸同时合格", hint: "联合密度 $f(x,y)$：体积表示概率；$\\iint f=1$。" },
  { id: 58, question: "落在合格区域的概率", hint: "$P((X,Y)\\in D)=\\iint_D f(x,y)\\,dxdy$；可用 Monte Carlo 验证。" },
  { id: 59, question: "两台设备是否独立", hint: "独立：$f(x,y)=f_X(x)f_Y(y)$；不相关不一定独立。" },
  { id: 60, question: "生产参数之间的关联", hint: "$\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)$；$\\rho=\\mathrm{Cov}/(\\sigma_X\\sigma_Y)$。" },
];

/** 下一阶段入口（第 61 课） */
export const PHASE11_NEXT = { id: 61, title: "大数定律" };
