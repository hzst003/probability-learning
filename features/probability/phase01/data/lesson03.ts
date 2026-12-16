import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson03: Phase01LessonContent = {
  id: 3,
  title: "随机事件与事件关系",
  realProblem: {
    question: "掷骰子时，出现偶数和出现大于 3 的数字是什么关系？",
    context:
      "两个事件可能重叠、互相包含，也可能完全无关。把事件写成集合后，关系就变得清晰，也便于后面计算概率。",
  },
  problemAnalysis: {
    lead: "先把两个事件用集合写出来，再比较它们的公共部分：",
    questions: [
      "偶数点数有哪些？",
      "大于 3 的点数有哪些？",
      "两者是否有公共元素？公共元素代表什么？",
    ],
  },
  concepts: [
    {
      title: "事件是样本空间的子集",
      body: "任意事件 A 都满足 A ⊆ Ω。事件发生，意味着实际出现的样本点落在 A 中。",
    },
    {
      title: "基本事件",
      body: "只包含一个样本点的事件，如掷骰子 A={5}。",
    },
    {
      title: "复合事件",
      body: "包含两个或更多样本点的事件，如“偶数”A={2,4,6}。",
    },
    {
      title: "事件之间的关系",
      body: "可通过包含、相等、相交（有公共样本点）、不相交等来描述。本课先用集合图建立直觉，下一课正式学习并与交。",
    },
  ],
  workedExample: {
    title: "案例：掷一颗骰子",
    setup: "Ω={1,2,3,4,5,6}。令 A=出现偶数={2,4,6}，B=出现大于 3={4,5,6}。",
    steps: [
      "A 与 B 都是 Ω 的子集，因此都是事件。",
      "A 含 3 个样本点，是复合事件；{4} 是基本事件。",
      "A 与 B 的公共样本点是 {4,6}，说明两事件可以同时发生。",
      "例如掷出 4：既属于偶数，也属于大于 3。",
    ],
    conclusion: "用集合表示事件后，“关系”就是集合之间的关系。",
  },
  visualId: "eventSetDiagram",
  visualCaption: "在 Ω 中画出 A（偶数）与 B（大于 3），重叠部分表示可同时发生的结果。",
  formula: {
    title: "事件的集合表示",
    latex: "A\\subseteq\\Omega",
    symbols: [
      { symbol: "A", meaning: "事件" },
      { symbol: "\\Omega", meaning: "样本空间" },
      { symbol: "\\subseteq", meaning: "包含于：A 的每个样本点都属于 Ω" },
    ],
    explanation: "事件不是抽象口号，而是 Ω 里一堆允许出现的结果。",
  },
  applications: [
    "质量检测：把缺陷类型写成集合，分析“外观不合格”与“尺寸不合格”是否重叠。",
    "考试成绩：事件“及格”与“优秀”之间存在包含关系。",
    "抽奖：一等奖、二等奖通常互不重叠，属于不同事件。",
  ],
  summary: [
    "事件是样本空间的子集。",
    "基本事件只含一个样本点；复合事件含多个样本点。",
    "两事件关系可通过公共样本点与包含关系理解。",
    "集合图是理解事件关系的基本工具。",
  ],
  exercises: [
    {
      id: "l03-q1",
      type: "concept",
      question: "什么是基本事件？请举一个掷骰子的例子。",
      answer: "只含一个样本点的事件，例如 {3}。",
      explanation: "基本事件对应最细的结果划分。",
    },
    {
      id: "l03-q2",
      type: "calculation",
      question: "Ω={1,2,3,4,5,6}，A={2,4,6}，B={4,5,6}。写出同时属于 A 和 B 的样本点。",
      answer: "{4,6}",
      explanation: "取两个集合的公共元素。",
    },
    {
      id: "l03-q3",
      type: "application",
      question: "学生成绩事件“≥90 分”与“≥60 分”是什么关系？",
      answer: "前者包含于后者（优秀一定及格，及格不一定优秀）。",
      explanation: "这是典型的事件包含关系。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
