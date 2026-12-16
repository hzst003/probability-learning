import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson02: Phase01LessonContent = {
  id: 2,
  title: "随机试验与样本空间",
  realProblem: {
    question: "抛两枚硬币，一共有多少种可能结果？",
    context:
      "很多人会说“两种：都是正面，或者有反面”。这样分类太粗，后面算概率会出错。正确做法是先完整列出所有基本结果，也就是建立样本空间。",
  },
  problemAnalysis: {
    lead: "在开始计数前，先确认试验是否满足随机试验条件，再逐一列出结果：",
    questions: [
      "两枚硬币是否要区分第一枚与第二枚？",
      "HH、HT、TH、TT 是否都应算作不同结果？",
      "如果只关心“正面个数”，样本空间会怎样变？",
    ],
  },
  concepts: [
    {
      title: "随机试验的三个基本条件",
      body: "（1）可以在相同条件下重复；（2）每次试验有多种可能结果；（3）试验前不能预知哪一个结果会出现。",
    },
    {
      title: "试验结果与样本点",
      body: "一次试验实际出现的每一个最基本结果叫样本点，常用 ω 表示。",
    },
    {
      title: "样本空间",
      body: "所有样本点组成的集合叫样本空间，记作 Ω。事件都是 Ω 的子集。",
    },
    {
      title: "有限与无限样本空间",
      body: "有限：样本点个数有限，如掷一颗骰子 Ω={1,2,3,4,5,6}。无限：样本点无穷多，如“测量零件长度的误差（连续取值）”。",
    },
  ],
  workedExample: {
    title: "案例：抛两枚可区分硬币",
    setup: "抛两枚硬币，按（第一枚，第二枚）记录结果，H=正面，T=反面。",
    steps: [
      "第一枚：H 或 T；第二枚：H 或 T。",
      "全部组合：HH、HT、TH、TT。",
      "因此 Ω={HH, HT, TH, TT}，共 4 个样本点。",
      "若只记录正面个数，则可写成 Ω'={0,1,2}，但这是另一套观察方式，基本事件的“等可能性”需要重新判断。",
    ],
    conclusion: "样本空间取决于你如何记录试验结果；列全样本点是概率建模的第一步。",
  },
  visualId: "sampleSpaceTree",
  visualCaption: "树状图把两步试验展开为 4 个末端样本点：HH、HT、TH、TT。",
  formula: {
    title: "样本空间的集合表示",
    latex: "\\Omega=\\{\\omega_1,\\omega_2,\\ldots,\\omega_n\\}",
    symbols: [
      { symbol: "\\Omega", meaning: "样本空间" },
      { symbol: "\\omega_i", meaning: "第 i 个样本点（基本结果）" },
      { symbol: "n", meaning: "有限情形下样本点总数" },
    ],
    explanation: "有限样本空间就是把所有基本结果写成集合。无限情形不能靠枚举穷尽，但仍用集合语言描述。",
  },
  applications: [
    "抛硬币、掷骰子：先写 Ω，再定义事件。",
    "抽检产品：Ω 可以是{合格,不合格}，或更细的缺陷类型集合。",
    "排队到达：若只记“有人/无人到达”，Ω 有限；若记到达时刻，则可能是无限样本空间。",
  ],
  summary: [
    "随机试验满足可重复、多结果、事先不可预知。",
    "样本点是最基本结果；样本空间是全部样本点的集合。",
    "有限样本空间可枚举；无限样本空间需用集合描述。",
    "样本空间的写法取决于观察口径。",
  ],
  exercises: [
    {
      id: "l02-q1",
      type: "concept",
      question: "样本空间是什么？它和样本点是什么关系？",
      answer: "样本空间是一次试验所有样本点构成的集合；每个样本点都是 Ω 中的元素。",
      explanation: "先有基本结果（样本点），再汇成全集 Ω。",
    },
    {
      id: "l02-q2",
      type: "calculation",
      question: "掷一颗公平骰子，写出样本空间，并说明它有多少个样本点。",
      answer: "Ω={1,2,3,4,5,6}，共 6 个样本点。",
      explanation: "每个点数都是一个基本结果。",
    },
    {
      id: "l02-q3",
      type: "application",
      question: "抛两枚硬币，若关心“至少一枚正面”，对应哪些样本点？",
      answer: "HH、HT、TH。",
      explanation: "从 Ω={HH,HT,TH,TT} 中去掉 TT 即可。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
