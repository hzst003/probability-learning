import type { Phase13LessonContent } from "../types";

export const lesson66: Phase13LessonContent = {
  id: 66,
  title: "中心极限定理",
  english: "Central Limit Theorem",
  question: "为什么样本均值趋向正态分布？",
  intro: {
    scenario:
      "工厂每天生产大量零件。单件长度的总体分布并不一定是正态：多数集中在目标附近，少数偏长，直方图右偏。质检员每次随机抽 30 件算平均长度，把这件事重复 1000 次。令人惊讶的是：原始长度可以偏斜，但这 1000 个样本均值的直方图却越来越像钟形。中心极限定理（CLT）正是解释这件事的数学语言。",
    question:
      "当总体不是正态分布时，样本均值 $\\bar X$ 的抽样分布为什么仍可能接近正态？$n=30$、$\\mu=100$、$\\sigma=2$ 时，理论标准误是多少？",
    thinking: [
      "总体偏斜，平均怎么会变“对称”？",
      "一次抽样的均值会变，是不是说明均值没有规律？",
      "标准误 $\\sigma/\\sqrt n$ 描述的是单件还是平均？",
      "是不是随便多小的 $n$ 都能说“一定正态”？",
    ],
    reveal:
      "在独立同分布且方差有限时，标准化后的样本均值 $(\\bar X-\\mu)/(\\sigma/\\sqrt n)$ 在 $n$ 充分大时近似标准正态，因而 $\\bar X\\approx N(\\mu,\\sigma^2/n)$。$n=30$、$\\sigma=2$ 时 $\\mathrm{SE}=2/\\sqrt{30}\\approx 0.365$。这是极限近似：偏斜很重或 $n$ 很小时，钟形可能还不明显。",
  },
  analysis: {
    problems: [
      "什么是总体分布、随机抽样与样本均值？",
      "什么是样本均值的抽样分布？它和总体分布有何不同？",
      "中心极限定理的条件与结论分别是什么？",
      "生产抽检里如何用 CLT 理解“批平均”？",
    ],
    reasons: [
      "总体分布描述“一件产品”的随机规律；抽样分布描述“一批平均”这个统计量在重复抽样下的规律。",
      "一次均值会变，是因为样本是随机的；重复很多次后，均值的直方图才显出稳定形状。",
      "CLT 需要独立性、同分布（或可弱化）与有限方差；结论是近似正态，不是任意 $n$ 的精确正态。",
      "质检看的是批平均是否偏离 $\\mu$，用 $\\mathrm{SE}=\\sigma/\\sqrt n$ 把偏离换成标准单位后再谈概率。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：右偏总体下，一次抽 30 件的示例（单位 mm）",
        headers: ["统计量", "数值", "说明"],
        rows: [
          ["总体均值 μ", "100", "目标长度"],
          ["总体标准差 σ", "2", "单件波动尺度"],
          ["样本量 n", "30", "每次抽检件数"],
          ["某次样本均值 X̄", "100.41", "随机实现，会变"],
          ["理论标准误 SE", "0.365", "$2/\\sqrt{30}$"],
        ],
        highlightRows: [4],
        note: "单次 100.41 离 100 约 0.41 mm，大约 1.1 个 SE，属于常见波动。",
      },
      {
        title: "表 2：重复抽样 1000 次后，样本均值的经验表现（示意）",
        headers: ["量", "理论", "模拟近似"],
        rows: [
          ["均值的平均", "100", "≈100.02"],
          ["均值的标准差", "0.365", "≈0.37"],
          ["直方图形状", "近似钟形", "中间高、两侧低"],
        ],
        note: "模拟不会次次相同；应分别报告理论值与模拟值。",
      },
      {
        title: "表 3：不同总体下，n=30 时抽样分布是否“更像正态”",
        headers: ["总体", "原始形状", "X̄ 的抽样分布（n=30）"],
        rows: [
          ["正态", "钟形", "仍近似正态"],
          ["均匀", "平坦", "已较接近钟形"],
          ["右偏", "右尾长", "明显比原始更对称"],
          ["双峰", "两个峰", "平均后峰常合并并变光滑"],
        ],
        note: "越偏斜，通常需要更大的 n 才能看到好的正态近似。",
      },
    ],
    observations: [
      "原始分布可以不是正态；讨论的对象换成“样本均值”后，形状可能改变。",
      "理论中心仍是 $\\mu$，宽度由 $\\sigma/\\sqrt n$ 控制。",
      "CLT 说的是近似，不要把它说成“任意样本量都一定服从正态”。",
    ],
  },
  knowledge: [
    {
      id: "k66-1",
      title: "总体分布是什么？",
      paragraphs: [
        "总体分布描述每一件产品长度 $X$ 可能取哪些值、取到的机会有多大。它可以是正态、均匀、右偏或双峰。",
        "生产上“大多数接近目标、少数偏长”就是右偏总体的直觉图像。",
      ],
      terms: [
        { term: "总体", meaning: "我们关心的全体产品长度的规律" },
        { term: "μ, σ", meaning: "总体期望与标准差（若存在）" },
      ],
    },
    {
      id: "k66-2",
      title: "随机抽样与样本均值",
      paragraphs: [
        "随机抽取 $n$ 件，得到 $X_1,\\ldots,X_n$。样本均值 $\\bar X=(X_1+\\cdots+X_n)/n$。",
        "每次重抽，名单不同，$\\bar X$ 也会变。所以 $\\bar X$ 本身是随机变量。",
      ],
    },
    {
      id: "k66-3",
      title: "抽样分布",
      paragraphs: [
        "把“抽 n 件算平均”重复很多遍，得到很多个 $\\bar X$，它们的直方图就是抽样分布的经验图像。",
        "第 65 课已说明：IID 时 $E(\\bar X)=\\mu$，$\\mathrm{Var}(\\bar X)=\\sigma^2/n$。本课补上形状：近似正态。",
      ],
    },
    {
      id: "k66-4",
      title: "中心极限定理（CLT）",
      paragraphs: [
        "设 $X_i$ 独立同分布，$E(X_i)=\\mu$，$\\mathrm{Var}(X_i)=\\sigma^2<\\infty$。当 $n$ 充分大时，",
        "$(\\bar X-\\mu)/(\\sigma/\\sqrt n)\\approx N(0,1)$，等价地 $\\bar X\\approx N(\\mu,\\sigma^2/n)$。",
      ],
      tip: {
        kind: "warn",
        text: "“充分大”取决于总体偏斜程度。不要声称任何 n 都一定正态。",
      },
    },
    {
      id: "k66-5",
      title: "为什么原始偏斜，平均却可能对称？",
      paragraphs: [
        "平均把许多独立波动叠在一起，极端值被稀释。方差有限时，叠加的结果往往被“中心化”成钟形。",
        "这不是魔法：若方差无限或严重依赖，结论可能失效。",
      ],
    },
    {
      id: "k66-6",
      title: "质检中的用途",
      paragraphs: [
        "批平均偏离目标几个标准误，可在近似正态下估算“这么偏纯属运气”的概率。",
        "下一课专门比较不同 n 时，钟形有多“瘦”。",
      ],
    },
  ],
  derivations: [
    {
      title: "从样本均值到标准化",
      steps: [
        { text: "样本均值：", tex: ["\\bar X=\\dfrac{X_1+\\cdots+X_n}{n}"] },
        { text: "期望与方差（IID）：", tex: ["E(\\bar X)=\\mu,\\qquad \\mathrm{Var}(\\bar X)=\\dfrac{\\sigma^2}{n}"] },
        { text: "标准误：", tex: ["\\mathrm{SE}=\\dfrac{\\sigma}{\\sqrt n}"] },
        { text: "标准化：", tex: ["Z_n=\\dfrac{\\bar X-\\mu}{\\sigma/\\sqrt n}"] },
      ],
      conclusion: "CLT 说：n 充分大时 Z_n 的分布接近标准正态，从而 X̄ 接近 N(μ, σ²/n)。",
    },
    {
      title: "代入 n=30, σ=2",
      steps: [
        { text: "计算标准误：", tex: ["\\mathrm{SE}=\\dfrac{2}{\\sqrt{30}}\\approx 0.365"] },
        { text: "近似分布：", tex: ["\\bar X\\approx N(100,\\,0.365^2)"] },
      ],
      conclusion: "批平均典型波动约 0.365 mm，远小于单件的 2 mm。",
    },
  ],
  formulas: [
    {
      title: "中心极限定理的工作公式",
      latex: "\\bar X \\approx N\\left(\\mu,\\dfrac{\\sigma^2}{n}\\right)",
      symbols: [
        { symbol: "\\bar X", meaning: "样本均值" },
        { symbol: "\\mu", meaning: "总体期望" },
        { symbol: "\\sigma", meaning: "总体标准差" },
        { symbol: "n", meaning: "样本量" },
      ],
      substitution: ["\\mu=100,\\ \\sigma=2,\\ n=30", "\\mathrm{SE}=2/\\sqrt{30}\\approx 0.365", "\\bar X\\approx N(100,\\,0.365^2)"],
      explanation: "在 IID 且方差有限、$n$ 充分大时使用。左侧是样本均值，右侧是近似分布。",
    },
    {
      title: "标准化形式",
      latex: "Z=\\dfrac{\\bar X-\\mu}{\\sigma/\\sqrt n}\\approx N(0,1)",
      symbols: [
        { symbol: "Z", meaning: "标准化后的样本均值" },
        { symbol: "\\mathrm{SE}", meaning: "$\\sigma/\\sqrt n$" },
      ],
      substitution: ["\\bar x=100.73", "Z=(100.73-100)/0.365\\approx 2.0"],
      explanation: "把均值换成无量纲的标准分数，便于查标准正态表或用软件算尾概率。",
    },
  ],
  figures: [
    {
      id: "clt-skew-to-bell",
      title: "右偏总体下，n=30 的样本均值直方图",
      caption: "重复抽样后，均值直方图叠加理论正态曲线。原始可偏斜，均值分布更接近钟形。",
    },
    {
      id: "clt-se-shrink",
      title: "标准误随 n 减小",
      caption: "SE=σ/√n。n 从 10 增到 1000，抽样分布越来越窄，均值更稳定。",
    },
  ],
  interactive: {
    id: "centralLimitLab",
    title: "互动实验：中心极限定理实验室",
    description:
      "左侧切换正态/均匀/右偏/双峰总体，右侧累计样本均值直方图并叠加理论正态。可抽样 1/100/1000 次，对照理论 SE 与经验标准差。",
  },
  cases: [
    {
      title: "来料批平均监控",
      field: "进料检验",
      scenario: "每批抽 30 件算平均长度，判断是否系统性偏长。",
      steps: [
        "先确认工序近似 IID，估计或给定 σ。",
        "计算 SE=σ/√30，把批平均换成标准分数。",
        "用正态近似评估极端偏离的概率，再决定是否停线。",
      ],
      result: "关注的是批平均的抽样分布，而不是单件直方图是否漂亮。",
    },
    {
      title: "为什么不能只看一件？",
      field: "现场培训",
      scenario: "有人拿一件 104 mm 的轴说“整批都偏了”。",
      steps: [
        "单件标准差若为 2 mm，104 只是约 2σ 事件，可能偶然。",
        "若 30 件平均也到 104，则偏离约 4/0.365≈11 个 SE，几乎不可能是运气。",
      ],
      result: "CLT + 标准误让“一件”和“一批平均”有不同的判断尺度。",
    },
  ],
  exercises: [
    {
      id: "e66-1",
      level: "basic",
      question: "IID，μ=100，σ=2，n=30。样本均值的理论标准误最接近？",
      options: [
        { text: "0.365", note: "2/√30≈0.365，正确。" },
        { text: "2", note: "2 是单件标准差，不是均值的标准误。" },
        { text: "0.067", note: "误用了 σ/n=2/30。" },
      ],
      correctIndex: 0,
      explanation: "SE=σ/√n=2/√30≈0.365。",
      verify: { expected: 0.365, display: "0.365" },
    },
    {
      id: "e66-2",
      level: "application",
      question: "总体右偏时，下列哪句更正确？",
      options: [
        { text: "只要 n 充分大，样本均值的抽样分布仍可能近似正态", note: "CLT 的正确理解。" },
        { text: "总体偏斜则样本均值一定也偏斜，与 n 无关", note: "忽略了平均的平滑作用。" },
        { text: "任意 n=2 时均值都精确服从正态", note: "过强结论，CLT 不保证任意小 n。" },
      ],
      correctIndex: 0,
      explanation: "CLT 是大样本近似；偏斜总体通常需要更大的 n。",
      verify: { expected: 1, display: "充分大时近似正态" },
    },
    {
      id: "e66-3",
      level: "comprehensive",
      question: "μ=100，σ=2，n=30。若 X̄=100.73，标准化 Z 最接近？",
      options: [
        { text: "2.0", note: "(100.73-100)/0.365≈2.0。" },
        { text: "0.365", note: "这是 SE 本身。" },
        { text: "0.73", note: "未除以 SE。" },
      ],
      correctIndex: 0,
      explanation: "Z=(X̄−μ)/SE≈0.73/0.365≈2。",
      verify: { expected: 2, display: "2" },
    },
  ],
  summary: {
    concepts: [
      "总体分布描述单件；抽样分布描述样本均值在重复抽样下的规律。",
      "CLT：IID、有限方差、$n$ 充分大时，X̄ 近似 N(μ, σ²/n)。",
      "原始分布可偏斜，均值分布仍可能接近钟形。",
      "不要声称任意小样本量都一定正态。",
    ],
    formulas: [
      "\\bar X\\approx N(\\mu,\\sigma^2/n)",
      "Z=(\\bar X-\\mu)/(\\sigma/\\sqrt n)\\approx N(0,1)",
      "\\mathrm{SE}=\\sigma/\\sqrt n",
    ],
    conditions: ["独立同分布（或可弱化）", "方差有限", "样本量充分大（与偏斜有关）"],
    pitfalls: [
      "把总体直方图和均值直方图当成一回事",
      "用 σ/n 当作标准误",
      "把近似说成精确恒成立",
    ],
  },
  next: {
    title: "第 67 课：样本量与分布形状",
    reason: "已经知道均值近似正态，下一课专门比较 n=10 与 n=1000：标准误如何变，直方图如何变瘦。",
    questions: ["SE 与 n 的关系？", "四组样本量并排时宽度差多少？", "为什么越大越稳？"],
  },
};
