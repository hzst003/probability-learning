/**
 * 「高级概率与综合应用」第 91—95 课（随机过程、马尔可夫链、泊松过程、排队论、生存分析）课程内容类型。
 * 13 个教学步骤：现实问题 → 问题分析 → 学习目标 → 基础概念 → 数学公式 → 逐步推导 → 数字例子
 * → 动态可视化 → 交互实验 → 结果分析 → 实际应用 → 课后练习 → 本节总结。
 */
import type { Phase02Formula, Phase02KnowledgeBlock, Phase02Summary, Phase02TocItem } from "../phase02/types";
import type { Phase03DataTable, Phase03Derivation, Phase03QuizQuestion } from "../phase03/types";
import type { Phase04NextLesson } from "../phase04/types";

export type Phase18InteractiveId = "machineStateLab" | "markovChainLab" | "poissonProcessLab" | "queueingTheoryLab" | "survivalAnalysisLab";

export type Phase18FigureId = "sample-paths" | "distribution-convergence" | "poisson-shape" | "queue-explosion" | "censoring-bias";

export interface Phase18Figure {
  id: Phase18FigureId;
  title: string;
  caption: string;
}

export interface Phase18Interactive {
  id: Phase18InteractiveId;
  title: string;
  description: string;
  steps: string[];
}

export interface Phase18ProblemAnalysis {
  /** 现实中的问题 */
  question: string;
  /** 对应的数学概念 / 工具 */
  concept: string;
}

export interface Phase18Application {
  field: string;
  title: string;
  text: string;
}

export interface Phase18LessonContent {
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
  problemAnalysis: Phase18ProblemAnalysis[];
  analysisNote: string;
  goals: string[];
  knowledge: Phase02KnowledgeBlock[];
  formulas: Phase02Formula[];
  derivations: Phase03Derivation[];
  data: {
    tables: Phase03DataTable[];
    observations: string[];
  };
  figures: Phase18Figure[];
  interactive: Phase18Interactive;
  analysis: {
    observations: string[];
    cautions: string[];
  };
  applications: Phase18Application[];
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
  next: Phase04NextLesson;
}

/** 页面主体（LessonBody18）需要的字段：图形与交互实验由各阶段自行渲染 */
export type Phase18LessonBody = Omit<Phase18LessonContent, "figures" | "interactive"> & {
  interactive: Omit<Phase18Interactive, "id">;
};

export const PHASE18_STAGE_TITLE = "阶段 10：高级概率与综合应用（91—95 课：随机过程与实际应用）";

export const PHASE18_LESSON_IDS = [91, 92, 93, 94, 95] as const;

export const PHASE18_TOC: Phase02TocItem[] = [
  { id: "scenario", label: "1 现实问题" },
  { id: "problem-analysis", label: "2 问题分析" },
  { id: "goals", label: "3 学习目标" },
  { id: "knowledge", label: "4 基础概念" },
  { id: "formula", label: "5 数学公式" },
  { id: "derivation", label: "6 逐步推导" },
  { id: "data", label: "7 数字例子" },
  { id: "figures", label: "8 动态可视化" },
  { id: "interactive", label: "9 交互实验" },
  { id: "analysis", label: "10 结果分析" },
  { id: "applications", label: "11 实际应用" },
  { id: "exercises", label: "12 课后练习" },
  { id: "summary", label: "13 本节总结" },
];

export const PHASE18_RELATION: { id: number; question: string; hint: string }[] = [
  {
    id: 91,
    question: "机器运行状态如何随时间变化？",
    hint: "随机过程 $\\{X(t)\\}$：每个时刻都是一个随机变量；一次模拟得到一条样本路径。",
  },
  {
    id: 92,
    question: "用户如何在不同页面之间切换？",
    hint: "马尔可夫链：下一步只看当前状态，$\\pi_{n+1}=\\pi_nP$，长期可能趋向 $\\pi P=\\pi$。",
  },
  {
    id: 93,
    question: "呼叫中心的电话到达有什么规律？",
    hint: "泊松过程：区间内次数 $\\sim\\text{Poisson}(\\lambda t)$，相邻间隔 $\\sim\\text{Exp}(\\lambda)$。",
  },
  {
    id: 94,
    question: "顾客在服务窗口要等多久？",
    hint: "M/M/1：$\\rho=\\lambda/\\mu<1$ 才稳定，$W=1/(\\mu-\\lambda)$；多窗口用 M/M/c（Erlang C）。",
  },
  {
    id: 95,
    question: "设备还能运行多长时间？",
    hint: "生存函数 $S(t)=P(T>t)$；有右删失时用 Kaplan–Meier：$\\hat S(t)=\\prod(1-d_i/n_i)$。",
  },
];

/** 下一段入口（第 96 课） */
export const PHASE18_NEXT = { id: 96, title: "高级概率：贝叶斯推断、信息熵与综合项目" };
