import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson04: Phase01LessonContent = {
  id: 4,
  title: "事件的并与交",
  realProblem: {
    question: "抽奖时，中奖条件是满足 A 条件或 B 条件，应该怎样计算？",
    context:
      "“或”并不总是把两个概率直接相加。如果有人同时满足 A 和 B，直接相加会把重叠部分算两次。并与交就是为了精确描述这种语言。",
  },
  problemAnalysis: {
    lead: "把日常语言翻译成集合运算：",
    questions: [
      "“A 或 B”对应哪种运算？",
      "“A 且 B”对应哪种运算？",
      "为什么 P(A)+P(B) 可能大于 P(A 或 B)？",
    ],
  },
  concepts: [
    {
      title: "事件 A 发生",
      body: "试验结果落入集合 A。",
    },
    {
      title: "事件的并 A∪B",
      body: "表示 A 与 B 至少一个发生，对应样本点属于 A 或属于 B（或同时属于两者）。",
    },
    {
      title: "事件的交 A∩B",
      body: "表示 A 与 B 同时发生，对应样本点既在 A 又在 B。",
    },
    {
      title: "并与交的区别",
      body: "并集更“宽”，包含只发生一个的情形；交集更“窄”，只保留同时发生的情形。",
    },
  ],
  workedExample: {
    title: "案例：100 人抽奖",
    setup:
      "活动规定：关注店铺（事件 A）或转发海报（事件 B）即可参与。已知 P(A)=0.40，P(B)=0.30，P(A∩B)=0.10。求至少满足一个条件的概率。",
    steps: [
      "“至少满足一个”即 A∪B。",
      "若直接 0.40+0.30=0.70，会把同时关注又转发的 0.10 算两次。",
      "正确做法：P(A∪B)=P(A)+P(B)-P(A∩B)=0.40+0.30-0.10=0.60。",
      "直观理解：先把两块区域面积相加，再减去重叠一次。",
    ],
    conclusion: "有重叠时必须减去交集，否则会重复计数。",
  },
  visualId: "vennUnionIntersect",
  visualCaption: "左图并集覆盖两圆全部；右图交集只保留重叠核心。",
  formula: {
    title: "一般加法公式",
    latex: "P(A\\cup B)=P(A)+P(B)-P(A\\cap B)",
    symbols: [
      { symbol: "A\\cup B", meaning: "A 或 B 发生（至少一个）" },
      { symbol: "A\\cap B", meaning: "A 且 B 同时发生" },
      { symbol: "P(\\cdot)", meaning: "事件发生的概率" },
    ],
    explanation:
      "P(A)+P(B) 把交集算了两次，所以要减掉一次 P(A∩B)。若 A 与 B 不可能同时发生，则交集概率为 0，公式退化为直接相加。",
  },
  applications: [
    "营销活动：统计“满足任一优惠条件”的用户占比。",
    "设备可靠性：至少一台故障 = 故障事件的并。",
    "质检：尺寸超差或外观缺陷都应判不合格，对应并事件。",
  ],
  summary: [
    "A∪B 表示至少一个发生；A∩B 表示同时发生。",
    "并集较宽，交集较窄。",
    "一般加法公式需要减去交集，避免重复计数。",
    "韦恩图能直观解释公式来源。",
  ],
  exercises: [
    {
      id: "l04-q1",
      type: "concept",
      question: "用一句话区分 A∪B 与 A∩B。",
      answer: "并是“至少一个发生”，交是“同时发生”。",
      explanation: "分别对应日常语言中的“或”与“且”（概率语境下的或含同时）。",
    },
    {
      id: "l04-q2",
      type: "calculation",
      question: "P(A)=0.5，P(B)=0.4，P(A∩B)=0.2，求 P(A∪B)。",
      answer: "0.7",
      explanation: "0.5+0.4-0.2=0.7。",
    },
    {
      id: "l04-q3",
      type: "application",
      question: "两台设备故障概率分别为 0.1 与 0.2，同时故障概率 0.05。求至少一台故障的概率。",
      answer: "0.25",
      explanation: "0.1+0.2-0.05=0.25。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
