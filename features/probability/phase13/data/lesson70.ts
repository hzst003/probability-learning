import type { Phase13LessonContent } from "../types";

export const lesson70: Phase13LessonContent = {
  id: 70,
  title: "概率收敛综合实验",
  english: "Probability Convergence Lab",
  question: "大规模随机实验有什么规律？",
  intro: {
    scenario:
      "本课把第 61—69 课的主线收进一个综合实验室：大数定律（累计平均靠近 μ）、中心极限定理（批平均的分布近似正态）、蒙特卡洛（用频率估合格率）、样本量效应（n=10 到 1000）。用户可设置总体均值、标准差、批大小、重复次数与合格范围，在同一总体下对照理论与模拟。",
    question: "单个随机结果与大量重复实验，分别告诉你什么？样本均值、抽样分布、蒙特卡洛估计如何分工？",
    thinking: [
      "LLN 和 CLT 是不是一回事？",
      "为什么一次实验不能证明收敛？",
      "非正态总体时理论合格率为何可能算不出？",
      "综合实验最重要的收获是什么？",
    ],
    reveal:
      "单个结果不确定；大量重复才出现规律。LLN 管“靠近哪里”，CLT 管“形状像什么”，蒙特卡洛管“复杂事件概率怎么估”，样本量管“有多稳”。理论值与模拟值始终分开显示。",
  },
  analysis: {
    problems: [
      "如何在同一总体下同时观察 LLN 与 CLT？",
      "蒙特卡洛合格率何时有理论对照？",
      "并排比较多种 n 要固定什么？",
    ],
    reasons: [
      "累计平均路径展示依概率收敛的直观。",
      "批平均直方图展示抽样分布与正态曲线。",
      "仅当总体为正态且合格区间明确时，合格率可精确用正态 CDF；否则以模拟为主。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：综合实验默认参数",
        headers: ["参数", "默认"],
        rows: [
          ["总体均值 μ", "100"],
          ["总体标准差 σ", "2"],
          ["CLT 每批 n", "30"],
          ["重复次数", "500"],
          ["合格区间", "[97,103]"],
        ],
      },
      {
        title: "表 2：四条主线对照",
        headers: ["主线", "看什么", "关键公式"],
        rows: [
          ["大数定律", "累计平均 → μ", "X̄→μ（依概率）"],
          ["中心极限定理", "X̄ 的分布形状", "X̄≈N(μ,σ²/n)"],
          ["蒙特卡洛", "合格频率", "P̂=M/N"],
          ["样本量", "SE 随 n", "SE=σ/√n"],
        ],
      },
      {
        title: "表 3：最终理解清单",
        headers: ["命题", "是否正确"],
        rows: [
          ["单个随机结果具有不确定性", "是"],
          ["大量重复会产生统计规律", "是"],
          ["样本均值估计总体期望", "是"],
          ["抽样分布可近似正态（条件满足时）", "是"],
          ["复杂概率可用蒙特卡洛估计", "是"],
        ],
      },
    ],
    observations: [
      "同一总体下切换实验，比分开五课更能看到概念分工。",
      "模拟路径会抖动：这不是 bug，而是随机性本身。",
    ],
  },
  knowledge: [
    {
      id: "k70-1",
      title: "大数定律回顾",
      paragraphs: ["累计样本均值依概率靠近 μ。实验 A 画的就是这条靠近过程。"],
    },
    {
      id: "k70-2",
      title: "依概率收敛",
      paragraphs: ["不是每一步更近，而是大幅偏离的概率趋向 0。"],
    },
    {
      id: "k70-3",
      title: "IID 与样本均值",
      paragraphs: ["独立同分布保证 E(X̄)=μ、Var(X̄)=σ²/n 可同时使用。"],
    },
    {
      id: "k70-4",
      title: "中心极限定理",
      paragraphs: ["实验 B：批平均直方图叠加理论正态。"],
    },
    {
      id: "k70-5",
      title: "正态近似与蒙特卡洛",
      paragraphs: ["计数问题可用正态近似二项；复杂区域用蒙特卡洛。"],
    },
    {
      id: "k70-6",
      title: "综合收获",
      paragraphs: [
        "不确定性在单次，规律在大量。",
        "估计、形状、尾概率、复杂事件——工具不同，目标不同。",
      ],
    },
  ],
  derivations: [
    {
      title: "三条公式并排",
      steps: [
        { text: "LLN 尺度：", tex: ["\\mathrm{Var}(\\bar X)=\\sigma^2/n"] },
        { text: "CLT 形状：", tex: ["\\bar X\\approx N(\\mu,\\sigma^2/n)"] },
        { text: "MC 误差：", tex: ["\\mathrm{SE}=\\sqrt{\\hat P(1-\\hat P)/N}"] },
      ],
      conclusion: "都出现 1/√n 或 1/√N：稳定性的共同货币是样本量。",
    },
    {
      title: "正态总体合格率（可算理论）",
      steps: [
        { text: "若 X~N(μ,σ²)，合格 [L,U]：", tex: ["P(L\\le X\\le U)=\\Phi\\big((U-\\mu)/\\sigma\\big)-\\Phi\\big((L-\\mu)/\\sigma\\big)"] },
      ],
      conclusion: "非正态总体时，综合实验室只显示模拟合格率。",
    },
  ],
  formulas: [
    {
      title: "样本均值标准误",
      latex: "\\mathrm{SE}(\\bar X)=\\dfrac{\\sigma}{\\sqrt n}",
      symbols: [
        { symbol: "n", meaning: "每批抽样数量" },
        { symbol: "\\sigma", meaning: "总体标准差" },
      ],
      substitution: ["\\sigma=2,\\ n=30", "\\mathrm{SE}\\approx 0.365"],
      explanation: "综合实验 B、D 都用它对照经验标准差。",
    },
    {
      title: "蒙特卡洛估计",
      latex: "\\hat P=\\dfrac{M}{N}",
      symbols: [
        { symbol: "M", meaning: "合格次数" },
        { symbol: "N", meaning: "模拟次数" },
      ],
      substitution: ["N=5000", "\\mathrm{SE}=\\sqrt{\\hat P(1-\\hat P)/5000}"],
      explanation: "实验 C 的核心输出。",
    },
  ],
  figures: [
    {
      id: "lln-path",
      title: "累计平均靠近 μ",
      caption: "大数定律路径：随着实验次数增加，累计平均围绕 μ 波动并趋于稳定。",
    },
    {
      id: "clt-vs-lln",
      title: "LLN / CLT / 蒙特卡洛对照",
      caption: "三者分工：靠近哪里、形状如何、复杂概率怎么估。",
    },
  ],
  interactive: {
    id: "probabilityConvergenceLab",
    title: "互动实验：概率收敛综合实验室",
    description:
      "四个面板：A 大数定律路径；B 原始分布 vs 样本均值分布；C 蒙特卡洛合格率；D 多种样本量对比。可改总体、批大小、合格范围并重新随机。",
  },
  cases: [
    {
      title: "阶段验收演示",
      field: "培训考核",
      scenario: "用同一总体依次展示 LLN、CLT、MC、样本量。",
      steps: ["先看累计平均", "再看均值直方图", "再估合格率", "最后改 n 看 SE"],
      result: "一条故事线讲完阶段 7 后半段。",
    },
    {
      title: "进入统计推断之前",
      field: "课程衔接",
      scenario: "下一阶段要从样本推断总体参数。",
      steps: ["确认已理解 X̄ 的期望、SE 与近似正态", "再学习置信区间与假设检验"],
      result: "第 71 课从“总体与样本”正式进入数理统计。",
    },
  ],
  exercises: [
    {
      id: "e70-1",
      level: "basic",
      question: "大数定律主要保证什么？",
      options: [
        { text: "样本均值靠近总体期望", note: "正确。" },
        { text: "单件一定等于 μ", note: "错误。" },
        { text: "任意小 n 下 X̄ 精确正态", note: "那是对 CLT 的误解。" },
      ],
      correctIndex: 0,
      explanation: "LLN：X̄ 依概率靠近 μ。",
      verify: { expected: 1, display: "靠近期望" },
    },
    {
      id: "e70-2",
      level: "application",
      question: "CLT 与 LLN 的主要差别？",
      options: [
        { text: "CLT 描述抽样分布形状，LLN 描述靠近中心", note: "正确。" },
        { text: "两者完全相同", note: "不准确。" },
        { text: "CLT 不需要样本量", note: "错误。" },
      ],
      correctIndex: 0,
      explanation: "一个管位置稳定性，一个管分布形态。",
      verify: { expected: 1, display: "形状vs中心" },
    },
    {
      id: "e70-3",
      level: "comprehensive",
      question: "σ=2，比较 n=10 与 n=1000，SE 之比（大/小）约为？",
      options: [
        { text: "10", note: "√100=10，SE_10/SE_1000≈10。" },
        { text: "100", note: "那是 n 之比。" },
        { text: "1", note: "错误。" },
      ],
      correctIndex: 0,
      explanation: "SE∝1/√n，√(1000/10)=10。",
      verify: { expected: 10, display: "10" },
    },
  ],
  summary: {
    concepts: [
      "单个随机结果不确定；大量重复出现规律。",
      "样本均值估计总体期望（LLN）。",
      "抽样分布可近似正态（CLT，条件满足时）。",
      "蒙特卡洛估计复杂概率。",
      "样本量通过 SE 控制稳定性。",
    ],
    formulas: [
      "\\bar X\\to\\mu",
      "\\bar X\\approx N(\\mu,\\sigma^2/n)",
      "\\hat P=M/N",
      "\\mathrm{SE}=\\sigma/\\sqrt n",
    ],
    conditions: ["IID 与有限方差", "近似结论需要足够样本量", "理论与模拟分列"],
    pitfalls: [
      "把一次模拟回跳当成理论失败",
      "混淆总体分布与抽样分布",
      "用近似冒充精确二项",
    ],
  },
  next: {
    title: "第 71 课：总体与样本",
    reason: "阶段 7 结束。下一阶段进入数理统计：区分总体与样本，为参数估计与假设检验做准备。",
    questions: ["总体参数与样本统计量有何不同？", "为何几乎总是只能观察样本？", "推断的目标是什么？"],
  },
};
