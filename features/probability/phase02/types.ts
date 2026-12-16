/**
 * 第二阶段（排列组合与计数原理）课程内容类型。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 */

export type Phase02InteractiveId =
  | "addition"
  | "multiplication"
  | "permutation"
  | "combination"
  | "repeat";

export interface Phase02Term {
  term: string;
  meaning: string;
}

export interface Phase02Tip {
  kind: "hint" | "warn";
  text: string;
}

export interface Phase02KnowledgeBlock {
  id: string;
  title: string;
  paragraphs: string[];
  terms?: Phase02Term[];
  /** 逐步计算过程，每一项是一行 */
  steps?: { title: string; lines: string[] };
  tip?: Phase02Tip;
}

export interface Phase02FormulaSymbol {
  symbol: string;
  meaning: string;
}

export interface Phase02Formula {
  title: string;
  latex: string;
  symbols: Phase02FormulaSymbol[];
  /** 代入具体数字的每一行（KaTeX 源码） */
  substitution: string[];
  explanation: string;
}

export interface Phase02Case {
  title: string;
  field: string;
  scenario: string;
  steps: string[];
  result: string;
}

export interface Phase02Comparison {
  title: string;
  intro?: string;
  headers: string[];
  rows: string[][];
  note?: string;
}

export interface Phase02QuizOption {
  text: string;
  /** 这个选项为什么正确 / 为什么不正确 */
  note: string;
}

/** 供验证脚本对照的数值信息（不影响页面显示） */
export interface Phase02QuizVerify {
  kind: "add" | "mul" | "A" | "C" | "pow" | "CR" | "fact" | "custom";
  args: number[];
  expected: number;
}

export interface Phase02QuizQuestion {
  id: string;
  level: "basic" | "application" | "comprehensive";
  question: string;
  options: Phase02QuizOption[];
  correctIndex: number;
  explanation: string;
  verify: Phase02QuizVerify;
}

export interface Phase02Summary {
  concepts: string[];
  /** KaTeX 源码 */
  formulas: string[];
  conditions: string[];
  pitfalls: string[];
}

export interface Phase02TocItem {
  id: string;
  label: string;
}

export interface Phase02LessonContent {
  id: number;
  title: string;
  english: string;
  /** 一句话说明本课要解决的问题 */
  question: string;
  intro: {
    scenario: string;
    thinking: string[];
    reveal: string;
  };
  knowledge: Phase02KnowledgeBlock[];
  formulas: Phase02Formula[];
  interactive: {
    id: Phase02InteractiveId;
    title: string;
    description: string;
  };
  cases: Phase02Case[];
  comparison: Phase02Comparison;
  exercises: Phase02QuizQuestion[];
  summary: Phase02Summary;
}

export const PHASE02_TOC: Phase02TocItem[] = [
  { id: "intro", label: "真实问题导入" },
  { id: "knowledge", label: "知识讲解" },
  { id: "interactive", label: "动手试一试" },
  { id: "formula", label: "数学公式" },
  { id: "cases", label: "实际案例" },
  { id: "comparison", label: "知识对比" },
  { id: "exercises", label: "课后练习" },
  { id: "summary", label: "本课总结" },
];

export const PHASE02_STAGE_TITLE = "阶段二：排列组合与计数原理";
