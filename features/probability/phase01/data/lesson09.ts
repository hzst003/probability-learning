import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson09: Phase01LessonContent = {
  id: 9,
  title: "概率的基本性质",
  realProblem: {
    question: "为什么一个事件的概率不能小于 0，也不能大于 1？",
    context:
      "概率是用来度量“可能性大小”的数。它必须满足一组基本规则，否则会出现“可能性超过必然”或“负的可能性”这类无意义结论。",
  },
  problemAnalysis: {
    lead: "用生活直觉检验几条边界：",
    questions: [
      "不可能发生的事情，可能性最小应该是多少？",
      "一定发生的事情，可能性最大应该是多少？",
      "两个不能同时发生的事件，总可能性如何合并？",
    ],
  },
  concepts: [
    {
      title: "非负性",
      body: "对任意事件 A，P(A)≥0。概率不能为负。",
    },
    {
      title: "规范性",
      body: "P(Ω)=1，必然事件概率为 1；相应地 P(∅)=0。",
    },
    {
      title: "概率的范围",
      body: "由非负性与对立事件性质可推得 0≤P(A)≤1。",
    },
    {
      title: "互斥可加性",
      body: "若 A∩B=∅，则 P(A∪B)=P(A)+P(B)。可推广到两两互斥的有限多个事件。",
    },
  ],
  workedExample: {
    title: "案例：检查概率是否合法",
    setup: "有人声称：P(A)=0.7，P(B)=0.8，且 A 与 B 互斥，于是 P(A∪B)=1.5。这样对吗？",
    steps: [
      "若 A 与 B 真互斥，可加性给出 P(A∪B)=0.7+0.8=1.5。",
      "但任何事件概率都不能超过 1，1.5 违法。",
      "说明前提有问题：要么两者并非互斥，要么给出的边际概率不成立。",
      "合法例子：P(A)=0.3，P(B)=0.4，互斥，则 P(A∪B)=0.7，落在 [0,1] 内。",
    ],
    conclusion: "基本性质既是公理，也是检查模型对错的尺子。",
  },
  visualId: "probabilityAxis",
  visualCaption: "概率数轴从 0（不可能）到 1（必然），任何事件都落在这段闭区间上。",
  formula: {
    title: "概率基本性质（摘要）",
    latex:
      "0\\le P(A)\\le 1,\\quad P(\\Omega)=1,\\quad P(\\emptyset)=0,\\quad A\\cap B=\\emptyset\\Rightarrow P(A\\cup B)=P(A)+P(B)",
    symbols: [
      { symbol: "P(A)", meaning: "事件 A 的概率" },
      { symbol: "\\Omega", meaning: "样本空间（必然事件）" },
      { symbol: "\\emptyset", meaning: "不可能事件" },
    ],
    explanation:
      "互斥可加是特殊加法；一般情况仍要用 P(A∪B)=P(A)+P(B)−P(A∩B)。对立事件则有 P(Ā)=1−P(A)。",
  },
  applications: [
    "检查统计报表里的概率/占比是否越界。",
    "互斥故障模式的总概率可直接相加。",
    "用对立事件快速计算补事件概率。",
  ],
  summary: [
    "概率非负，且不超过 1。",
    "P(Ω)=1，P(∅)=0。",
    "互斥事件满足可加性。",
    "基本性质可检验建模是否合理。",
  ],
  exercises: [
    {
      id: "l09-q1",
      type: "concept",
      question: "为什么概率不能大于 1？",
      answer: "因为必然事件已经是最大可能性，其概率定义为 1，任何事件都不超过必然事件。",
      explanation: "由规范性与单调性/对立事件关系得到 0≤P(A)≤1。",
    },
    {
      id: "l09-q2",
      type: "calculation",
      question: "A 与 B 互斥，P(A)=0.25，P(B)=0.15，求 P(A∪B)。",
      answer: "0.40",
      explanation: "互斥则可直接相加。",
    },
    {
      id: "l09-q3",
      type: "application",
      question: "报告写着某互斥分类占比为 0.55、0.50、0.20，总和 1.25。问题在哪里？",
      answer: "违反概率规范：互斥完备类之和应不超过（通常等于）1。",
      explanation: "数据或分类定义存在错误。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
