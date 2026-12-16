import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson08: Phase01LessonContent = {
  id: 8,
  title: "几何概型",
  realProblem: {
    question: "公交车站有一段 10 分钟的随机到站时间，乘客在随机时刻到达，等待时间如何计算？",
    context:
      "到达时刻可以是连续区间里的任意一点，无法像骰子那样“数出有限个等可能结果”。这时要用几何测度（长度、面积、体积）的比例来定义概率。",
  },
  problemAnalysis: {
    lead: "先判断为什么古典概型不够用：",
    questions: [
      "可能的到达时刻是有限个点，还是整个时间段？",
      "“等可能”在连续情形下应如何理解？",
      "有利结果对应线段上的哪一段？",
    ],
  },
  concepts: [
    {
      title: "为何不能直接数结果",
      body: "连续型结果有无穷多个点，点数比为∞/∞没有意义，必须改用几何度量。",
    },
    {
      title: "几何概型",
      body: "样本空间可看成几何区域，且结果在区域内“均匀”出现时，事件概率等于有利区域测度与总测度之比。",
    },
    {
      title: "长度 / 面积 / 体积型",
      body: "一维用长度，二维用面积，三维用体积。本质都是“有利部分占整体的比例”。",
    },
    {
      title: "与古典概型的区别",
      body: "古典概型数离散基本事件；几何概型量连续区域。两者都依赖某种等可能性（均匀性）。",
    },
  ],
  workedExample: {
    title: "案例：公交车等待",
    setup: "公交车每 10 分钟一班，乘客到达时刻在 10 分钟内均匀随机。求等待时间不超过 5 分钟的概率。",
    steps: [
      "把发车间隔看成线段 [0,10]，乘客到达点在该线段上均匀分布。",
      "若把 0 视为上一班刚走，则等待时间 ≤5 对应到达落在后半段长度 5 的区间（或等价地，有利长度为 5）。",
      "总长度 10，有利长度 5，故 P=5/10=1/2。",
      "更一般：有利长度 / 总长度。圆形靶、矩形落点同理，只是把长度换成面积。",
    ],
    conclusion: "几何概型用测度比例代替计数比例。",
  },
  visualId: "geometricRegions",
  visualCaption: "长度、矩形面积、圆形面积与公交等待线段，共同说明“测度之比”。",
  formula: {
    title: "几何概型概率公式",
    latex: "P(A)=\\dfrac{m(A)}{m(\\Omega)}",
    symbols: [
      { symbol: "m(A)", meaning: "构成事件 A 的几何区域测度（长/面积/体积）" },
      { symbol: "m(\\Omega)", meaning: "样本空间区域的测度" },
    ],
    explanation: "在均匀假设下，概率就是有利区域占全部区域的比例。",
  },
  applications: [
    "随机到站与等待时间。",
    "飞镖命中靶心（面积比）。",
    "在时间窗内随机选择一个时刻。",
  ],
  summary: [
    "连续结果不能靠有限计数。",
    "几何概型用长度/面积/体积之比定义概率。",
    "前提是区域内均匀分布。",
    "与古典概型都体现“等可能”，但度量方式不同。",
  ],
  exercises: [
    {
      id: "l08-q1",
      type: "concept",
      question: "几何概型与古典概型最主要的差别是什么？",
      answer: "古典概型对有限基本事件计数；几何概型对连续区域做测度比。",
      explanation: "一个离散，一个连续。",
    },
    {
      id: "l08-q2",
      type: "calculation",
      question: "在长度为 8 的线段上均匀取点，落在其中长度为 2 的子线段的概率是多少？",
      answer: "2/8=1/4",
      explanation: "有利长度除以总长度。",
    },
    {
      id: "l08-q3",
      type: "application",
      question: "圆形靶半径为 2，靶心圆半径为 1，飞镖均匀落在大圆内，命中靶心概率是多少？",
      answer: "π(1)^2 / π(2)^2 = 1/4",
      explanation: "面积比，π 约去。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
