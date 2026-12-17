/**
 * 「数学期望、方差与标准差」（第 41—45 课）课程内容类型。
 * 复用 phase02 / phase03 / phase04 已有的内容结构，只补充本阶段新增的字段。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 *
 * 11 步教学顺序（先讲真实问题，再讲数学知识）：
 * 1 现实问题  2 问题分析  3 数据观察  4 知识讲解  5 公式推导  6 图形可视化
 * 7 互动实验  8 实际应用  9 课堂练习  10 本课总结  11 下一课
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

export type Phase08InteractiveId =
  | "profitSimulator"
  | "lotteryLab"
  | "lengthLab"
  | "varianceLab"
  | "stabilityLab";

export type Phase08FigureId =
  | "profit-contrib"
  | "profit-balance"
  | "lottery-net"
  | "lottery-pmf"
  | "riemann-slices"
  | "uniform-midpoint"
  | "deviation-squares"
  | "spread-compare"
  | "sigma-curves"
  | "sigma-bands";

export interface Phase08Figure {
  id: Phase08FigureId;
  title: string;
  caption: string;
}

export interface Phase08Interactive {
  id: Phase08InteractiveId;
  title: string;
  description: string;
}

export interface Phase08LessonContent {
  id: number;
  title: string;
  english: string;
  /** 副标题：本课要回答的现实问题 */
  question: string;
  /** 1. 现实问题 */
  intro: {
    scenario: string;
    thinking: string[];
    reveal: string;
  };
  /** 2. 问题分析：为什么会出现这个问题 */
  analysis: {
    problems: string[];
    reasons: string[];
  };
  /** 3. 数据观察 */
  data: {
    tables: Phase03DataTable[];
    observations: string[];
  };
  /** 4. 知识讲解（从零基础解释） */
  knowledge: Phase02KnowledgeBlock[];
  /** 5. 公式推导 */
  derivations: Phase03Derivation[];
  formulas: Phase02Formula[];
  /** 6. 图形可视化 */
  figures: Phase08Figure[];
  /** 7. 互动实验 */
  interactive: Phase08Interactive;
  /** 8. 实际应用 */
  cases: Phase02Case[];
  /** 9. 课堂练习（3 题，由易到难） */
  exercises: Phase03QuizQuestion[];
  /** 10. 本课总结 */
  summary: Phase02Summary;
  /** 11. 下一课 */
  next: Phase04NextLesson;
}

export const PHASE08_STAGE_TITLE = "阶段 05：数学期望与离散程度（41—45 课）";

export const PHASE08_LESSON_IDS = [41, 42, 43, 44, 45] as const;

export const PHASE08_TOC: Phase02TocItem[] = [
  { id: "intro", label: "1 现实问题" },
  { id: "analysis", label: "2 问题分析" },
  { id: "data", label: "3 数据观察" },
  { id: "knowledge", label: "4 知识讲解" },
  { id: "formula", label: "5 公式推导" },
  { id: "figures", label: "6 图形可视化" },
  { id: "interactive", label: "7 互动实验" },
  { id: "cases", label: "8 实际应用" },
  { id: "exercises", label: "9 课堂练习" },
  { id: "summary", label: "10 本课总结" },
  { id: "next", label: "11 下一课" },
];

/** 第 41—45 课的知识链：每一课解决的问题 */
export const PHASE08_RELATION: { id: number; question: string; hint: string }[] = [
  { id: 41, question: "一件产品长期平均收益是多少？", hint: "数学期望 = 每种结果乘以它的概率，再相加（概率加权平均）。" },
  { id: 42, question: "抽奖长期平均是赚还是亏？", hint: "先把奖金换成净收益，再用离散型期望的五步法计算。" },
  { id: 43, question: "连续变化的长度怎样求平均？", hint: "把区间切成无数小段，求和变成积分 $E(X)=\\int xf(x)dx$。" },
  { id: 44, question: "两条生产线的误差谁更大？", hint: "偏差平方的平均值就是方差：方差越大，数据越分散。" },
  { id: 45, question: "如何衡量产品质量稳定性？", hint: "标准差 = √方差，单位与原始数据相同，可直接解释为“典型波动”。" },
];

/** 下一课（第 46—50 课：本阶段后半段） */
export const PHASE08_UPCOMING: { id: number; title: string }[] = [
  { id: 46, title: "期望的性质" },
  { id: 47, title: "方差的性质" },
  { id: 48, title: "协方差" },
  { id: 49, title: "相关系数" },
  { id: 50, title: "数字特征综合应用" },
];
