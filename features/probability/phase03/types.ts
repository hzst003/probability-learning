/**
 * 「条件概率与概率计算」（第 16—20 课）课程内容类型。
 * 与第二阶段（phase02）共用大部分内容结构，因此直接复用其类型；
 * 这里只补充本阶段新增的数据表、公式推导、图形和练习校验信息。
 * 所有字符串字段都支持 `$...$` 行内 KaTeX 公式（见 RichText 组件）。
 */
import type {
  Phase02Case,
  Phase02Comparison,
  Phase02Formula,
  Phase02KnowledgeBlock,
  Phase02QuizQuestion,
  Phase02Summary,
  Phase02TocItem,
} from "../phase02/types";

export type Phase03InteractiveId =
  | "conditional"
  | "multiplication"
  | "totalProbability"
  | "bayes"
  | "independence";

export type Phase03FigureId =
  | "conditional-venn"
  | "draw-trees"
  | "line-tree-bars"
  | "bayes-frequency"
  | "independence-mosaic"
  | "shared-power";

/** 案例数据表。单元格支持 `$...$` 公式。 */
export interface Phase03DataTable {
  title: string;
  headers: string[];
  rows: string[][];
  /** 需要高亮的行下标（从 0 开始） */
  highlightRows?: number[];
  note?: string;
}

/** 逐步推导中的一步：先用文字说明，再（可选）给出居中的 KaTeX 公式 */
export interface Phase03DerivationStep {
  text: string;
  /** KaTeX 源码，每个元素单独居中一行 */
  tex?: string[];
}

export interface Phase03Derivation {
  title: string;
  intro?: string;
  steps: Phase03DerivationStep[];
  /** 结果的实际意义 */
  conclusion: string;
}

export interface Phase03Figure {
  id: Phase03FigureId;
  title: string;
  caption: string;
}

/** 供验证脚本对照的数值信息（不影响页面显示） */
export interface Phase03QuizVerify {
  /** 正确答案的数值（脚本会用独立算法重新计算后对照） */
  expected: number;
  /** 正确选项中必须出现的文字（例如 "27.94%"） */
  display: string;
}

export type Phase03QuizQuestion = Omit<Phase02QuizQuestion, "verify"> & {
  verify: Phase03QuizVerify;
};

export interface Phase03LessonContent {
  id: number;
  title: string;
  english: string;
  /** 本课核心问题 */
  question: string;
  intro: {
    scenario: string;
    thinking: string[];
    reveal: string;
  };
  /** 数据展示：一张或多张表格，以及对数据关系的分析 */
  data: {
    tables: Phase03DataTable[];
    analysis: string[];
  };
  knowledge: Phase02KnowledgeBlock[];
  figures: Phase03Figure[];
  derivations: Phase03Derivation[];
  formulas: Phase02Formula[];
  interactive: {
    id: Phase03InteractiveId;
    title: string;
    description: string;
  };
  cases: Phase02Case[];
  comparison: Phase02Comparison;
  exercises: Phase03QuizQuestion[];
  summary: Phase02Summary;
}

export const PHASE03_STAGE_TITLE = "阶段三：条件概率与概率计算";

export const PHASE03_LESSON_IDS = [16, 17, 18, 19, 20] as const;

export const PHASE03_TOC: Phase02TocItem[] = [
  { id: "intro", label: "真实问题导入" },
  { id: "data", label: "数据展示" },
  { id: "knowledge", label: "知识讲解" },
  { id: "figures", label: "图形辅助" },
  { id: "formula", label: "公式推导与计算" },
  { id: "interactive", label: "动手试一试" },
  { id: "cases", label: "实际案例" },
  { id: "comparison", label: "知识对比" },
  { id: "exercises", label: "课后练习" },
  { id: "summary", label: "本课总结" },
];
