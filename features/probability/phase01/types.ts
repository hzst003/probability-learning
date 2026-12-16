export type Phase01VisualId =
  | "randomVsDeterministic"
  | "sampleSpaceTree"
  | "eventSetDiagram"
  | "vennUnionIntersect"
  | "complementDiagram"
  | "inclusionMutex"
  | "classicalDiceLottery"
  | "geometricRegions"
  | "probabilityAxis"
  | "frequencyTrend";

export interface Phase01TocItem {
  id: string;
  label: string;
}

export interface Phase01Concept {
  title: string;
  body: string;
}

export interface Phase01WorkedExample {
  title: string;
  setup: string;
  steps: string[];
  conclusion: string;
}

export interface Phase01FormulaSymbol {
  symbol: string;
  meaning: string;
}

export interface Phase01Formula {
  title: string;
  latex: string;
  symbols: Phase01FormulaSymbol[];
  explanation: string;
}

export interface Phase01Exercise {
  id: string;
  type: "concept" | "calculation" | "application";
  question: string;
  answer: string;
  explanation: string;
}

export interface Phase01LessonContent {
  id: number;
  title: string;
  realProblem: {
    question: string;
    context: string;
  };
  problemAnalysis: {
    lead: string;
    questions: string[];
  };
  concepts: Phase01Concept[];
  workedExample: Phase01WorkedExample;
  visualId: Phase01VisualId;
  visualCaption: string;
  formula: Phase01Formula;
  applications: string[];
  summary: string[];
  exercises: Phase01Exercise[];
  toc: Phase01TocItem[];
}

export const PHASE01_TOC_TEMPLATE: Phase01TocItem[] = [
  { id: "real-problem", label: "现实问题" },
  { id: "problem-analysis", label: "问题分析" },
  { id: "concepts", label: "基础概念" },
  { id: "worked-example", label: "具体数字案例" },
  { id: "visual", label: "图形解释" },
  { id: "formula", label: "数学公式" },
  { id: "applications", label: "生活与生产应用" },
  { id: "summary", label: "本课总结" },
  { id: "exercises", label: "课后练习" },
];
