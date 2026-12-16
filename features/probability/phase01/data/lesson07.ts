import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson07: Phase01LessonContent = {
  id: 7,
  title: "古典概型",
  realProblem: {
    question: "一个抽奖箱里有 10 张相同大小的号码卡，每张卡中奖机会是否相同？",
    context:
      "如果卡片大小、材质、搅拌方式都保证“抓到任一编号同样容易”，就可以用古典概型：用有利结果数除以总结果数。一旦等可能性被破坏，公式就不能直接用。",
  },
  problemAnalysis: {
    lead: "使用古典概型前，必须检查两个前提：",
    questions: [
      "样本点是不是有限个？",
      "每个基本结果是不是等可能？",
      "所求事件包含多少个基本结果？",
    ],
  },
  concepts: [
    {
      title: "古典概型",
      body: "满足有限性与等可能性的概率模型：样本点有限，且每个基本事件发生可能性相同。",
    },
    {
      title: "有限性",
      body: "Ω 中只有有限个样本点，因而可以计数。",
    },
    {
      title: "等可能性",
      body: "每个基本事件概率相等。例如公平骰子每面 1/6；同规格充分搅拌的抽奖卡每张 1/10。",
    },
    {
      title: "有利结果数",
      body: "事件 A 中包含的基本事件个数，记作 |A| 或 n(A)。",
    },
  ],
  workedExample: {
    title: "案例：抽奖箱与骰子",
    setup: "抽奖箱有 10 张卡，编号 1—10，抽到 7 视为中奖。另：掷公平骰子求偶数概率。",
    steps: [
      "抽奖：总基本事件数 n(Ω)=10，有利事件 A={7}，n(A)=1，故 P(A)=1/10。",
      "骰子：Ω 有 6 个等可能结果，偶数 A={2,4,6}，n(A)=3，故 P(A)=3/6=1/2。",
      "若某张卡明显更大更好抽，等可能性失败，不能再用 1/10。",
      "关键是先确认模型假设，再做除法。",
    ],
    conclusion: "古典概型概率 = 有利基本事件数 / 基本事件总数。",
  },
  visualId: "classicalDiceLottery",
  visualCaption: "骰子六面与十张同规格号码卡，形象表达“有限 + 等可能”。",
  formula: {
    title: "古典概型概率公式",
    latex: "P(A)=\\dfrac{n(A)}{n(\\Omega)}",
    symbols: [
      { symbol: "n(A)", meaning: "事件 A 包含的基本事件数（有利结果数）" },
      { symbol: "n(\\Omega)", meaning: "样本空间中基本事件总数" },
      { symbol: "P(A)", meaning: "事件 A 的概率" },
    ],
    explanation:
      "公式成立的前提是：结果有限且每个基本事件等可能。缺少任一条件都不能直接套用。",
  },
  applications: [
    "扑克牌：从 52 张中抽红桃 A，概率 1/52。",
    "抽奖箱：公平抽号。",
    "掷骰子、抛硬币等经典等可能试验。",
  ],
  summary: [
    "古典概型要求有限性与等可能性。",
    "概率等于有利数除以总数。",
    "等可能性被破坏时公式失效。",
    "先计数，再相除。",
  ],
  exercises: [
    {
      id: "l07-q1",
      type: "concept",
      question: "古典概型必须满足哪两个关键条件？",
      answer: "有限性、等可能性。",
      explanation: "两者缺一不可。",
    },
    {
      id: "l07-q2",
      type: "calculation",
      question: "一副 52 张牌中随机抽 1 张，求抽到黑桃的概率。",
      answer: "13/52=1/4",
      explanation: "黑桃 13 张，总数 52，且每张等可能。",
    },
    {
      id: "l07-q3",
      type: "application",
      question: "若抽奖箱里有一张卡被揉成一团更易被捏到，还能直接用古典概型吗？",
      answer: "不能，因为等可能性被破坏。",
      explanation: "此时需要其他模型或重新设计抽奖以保证公平。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
