import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson05: Phase01LessonContent = {
  id: 5,
  title: "对立事件",
  realProblem: {
    question: "一件产品检测时，合格与不合格如何表示？",
    context:
      "在只关心“是否合格”的模型里，结果非此即彼：合格与不合格恰好把所有可能分完，且不会同时成立。这就是对立事件。",
  },
  problemAnalysis: {
    lead: "判断两个事件是否对立，看两件事：",
    questions: [
      "它们能否同时发生？",
      "它们合起来是否覆盖全部样本空间？",
      "如果只互斥但不覆盖全部，还能叫对立吗？",
    ],
  },
  concepts: [
    {
      title: "对立事件",
      body: "事件 A 的对立事件（或余事件）记作 Ā（也常写作 A^c），表示“A 不发生”。",
    },
    {
      title: "与样本空间的关系",
      body: "A 与 Ā 满足：A∪Ā=Ω，且 A∩Ā=∅。也就是：二者互不重叠，合起来正好是全部可能。",
    },
    {
      title: "对立事件的概率",
      body: "因为必然事件概率为 1，且 A 与 Ā 互斥，所以 P(A)+P(Ā)=1，从而 P(Ā)=1-P(A)。",
    },
  ],
  workedExample: {
    title: "案例：产品合格率",
    setup: "某批次抽检中，事件 A=“产品合格”，已知 P(A)=0.97。求不合格概率。",
    steps: [
      "不合格就是 A 的对立事件 Ā。",
      "A 与 Ā 不会同时发生，且合起来覆盖全部产品。",
      "P(Ā)=1-P(A)=1-0.97=0.03。",
      "若题目只给合格率，用对立事件往往比重新建模更快。",
    ],
    conclusion: "对立事件把“不发生”转成 1 减去“发生”。",
  },
  visualId: "complementDiagram",
  visualCaption: "Ω 中蓝色区域为 A，其余区域为 Ā，两者无重叠且铺满全空间。",
  formula: {
    title: "对立事件概率公式",
    latex: "P(\\bar{A})=1-P(A)",
    symbols: [
      { symbol: "A", meaning: "原事件" },
      { symbol: "\\bar{A}", meaning: "A 的对立事件（A 不发生）" },
      { symbol: "1", meaning: "必然事件 Ω 的概率" },
    ],
    explanation: "由 P(A)+P(Ā)=P(Ω)=1 直接得到。计算“至少一次成功”等命题时也常用此式。",
  },
  applications: [
    "质检：不合格率 = 1 − 合格率。",
    "抽奖：未中奖概率 = 1 − 中奖概率。",
    "运维：设备故障概率 = 1 − 正常运行概率。",
  ],
  summary: [
    "对立事件表示“该事件不发生”。",
    "A 与 Ā 互斥且并起来等于 Ω。",
    "P(Ā)=1−P(A)。",
    "互斥只保证不能同时发生；对立还要求合起来覆盖全部。",
  ],
  exercises: [
    {
      id: "l05-q1",
      type: "concept",
      question: "对立事件与互斥事件的关键差别是什么？",
      answer: "对立必须互斥，并且两者并集等于整个样本空间；互斥只要求交集为空。",
      explanation: "互斥是对立的必要条件，但不是充分条件。",
    },
    {
      id: "l05-q2",
      type: "calculation",
      question: "P(A)=0.35，求 P(Ā)。",
      answer: "0.65",
      explanation: "1-0.35=0.65。",
    },
    {
      id: "l05-q3",
      type: "application",
      question: "抽奖中奖概率为 8%，未中奖概率是多少？",
      answer: "92%",
      explanation: "未中奖是中奖的对立事件：1-0.08=0.92。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
