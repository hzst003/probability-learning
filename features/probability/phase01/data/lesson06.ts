import type { Phase01LessonContent } from "../types";
import { PHASE01_TOC_TEMPLATE } from "../types";

export const lesson06: Phase01LessonContent = {
  id: 6,
  title: "事件的包含与互斥",
  realProblem: {
    question: "掷骰子时，出现数字 2 和出现数字 4，能否同时发生？",
    context:
      "一次掷骰子只能得到一个点数，所以“出现 2”与“出现 4”不可能同时成立。这是互斥。另一类关系是包含：例如“出现 6”包含于“出现偶数”。本课要把这两种关系分清，并强调：互斥不一定是对立。",
  },
  problemAnalysis: {
    lead: "遇到两个事件，先问：",
    questions: [
      "一个发生时，另一个是否必然发生？（包含）",
      "两者能否同时发生？（互斥）",
      "若互斥，它们合起来是否等于全部 Ω？（是否对立）",
    ],
  },
  concepts: [
    {
      title: "包含关系与子事件",
      body: "若 A ⊆ B，则称 A 是 B 的子事件：A 发生时 B 一定发生。例如 A={6}，B={2,4,6}。",
    },
    {
      title: "相等事件",
      body: "若 A ⊆ B 且 B ⊆ A，则 A=B，两个事件含有完全相同的样本点。",
    },
    {
      title: "互斥事件",
      body: "若 A∩B=∅，则 A 与 B 互斥（互不相容），不能同时发生。",
    },
    {
      title: "互斥与对立的区别",
      body: "对立必须互斥，并且 A∪B=Ω。仅互斥时，可能还有第三种结果留在外面。例如 {2} 与 {4} 互斥，但并起来不是整个 Ω。",
    },
  ],
  workedExample: {
    title: "案例：掷骰子事件关系判断",
    setup: "Ω={1,2,3,4,5,6}。令 A={2}，B={4}，C={2,4,6}，D={1,2,3,4,5,6}。",
    steps: [
      "A∩B=∅，所以 A 与 B 互斥，不能同时发生。",
      "A∪B={2,4}≠Ω，所以 A 与 B 不是对立事件。",
      "A ⊆ C，因为掷出 2 时一定是偶数，所以 A 是 C 的子事件。",
      "C 的对立事件是 {1,3,5}，不是 A 或 B。",
    ],
    conclusion: "互斥只说明“不能一起发生”；对立还要求“二者穷尽全部可能”。",
  },
  visualId: "inclusionMutex",
  visualCaption: "左图小圆落在大圆内表示包含；右图两圆分离表示互斥。",
  formula: {
    title: "包含与互斥的集合刻画",
    latex: "A\\subseteq B,\\quad A\\cap B=\\emptyset",
    symbols: [
      { symbol: "A\\subseteq B", meaning: "A 发生则 B 一定发生" },
      { symbol: "A\\cap B=\\emptyset", meaning: "A 与 B 无公共样本点，互斥" },
      { symbol: "\\emptyset", meaning: "空集，表示不可能同时发生" },
    ],
    explanation: "互斥时若还满足 A∪B=Ω，才升级为对立。不要把两者混为一谈。",
  },
  applications: [
    "成绩等级：优秀 ⊆ 及格。",
    "故障模式：两种互斥故障码不能同时报出。",
    "抽奖等级：一等奖与二等奖通常互斥，但并未覆盖“未中奖”，因此不是对立。",
  ],
  summary: [
    "A⊆B 表示 A 是 B 的子事件。",
    "A∩B=∅ 表示互斥，不能同时发生。",
    "互斥不一定对立；对立=互斥+并集为 Ω。",
    "集合图能快速判断关系类型。",
  ],
  exercises: [
    {
      id: "l06-q1",
      type: "concept",
      question: "为什么说“互斥事件不一定是对立事件”？",
      answer: "因为互斥只要求交集为空，对立还要求并集等于样本空间。",
      explanation: "例如骰子的 {1} 与 {2} 互斥，但还有 3,4,5,6。",
    },
    {
      id: "l06-q2",
      type: "calculation",
      question: "Ω={1,2,3,4,5,6}，A={2,4}，B={1,3,5}。判断 A 与 B 是否互斥，是否对立。",
      answer: "互斥：是（交集为空）；对立：否（并集缺少 6）。",
      explanation: "A∪B={1,2,3,4,5}≠Ω。",
    },
    {
      id: "l06-q3",
      type: "application",
      question: "抽奖中“一等奖”与“未中奖”是对立事件吗？",
      answer: "一般不是，因为还可能有二等奖、三等奖等其他结果。",
      explanation: "除非奖项设计里只有“一等奖/非一等奖”这种二分法。",
    },
  ],
  toc: PHASE01_TOC_TEMPLATE,
};
