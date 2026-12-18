import type { Phase13LessonContent } from "../types";

export const lesson69: Phase13LessonContent = {
  id: 69,
  title: "随机模拟与蒙特卡洛",
  english: "Monte Carlo Simulation",
  question: "如何用计算机估计复杂概率？",
  intro: {
    scenario:
      "工厂同时检测长度与宽度，必须两者都合格才算合格。若合格区域形状复杂，解析积分可能很难。蒙特卡洛做法是：计算机随机生成大量产品，数一数有多少落在合格区，用比例估计概率。同一思想也能估计圆周率、硬币正面概率。",
    question: "若模拟 N 次、命中 M 次，概率估计与标准误是什么？为何增大 N 通常更稳？",
    thinking: [
      "模拟是不是在“作弊写答案”？",
      "误差会不会每一步都单调变小？",
      "理论概率什么时候能算，什么时候只能模拟？",
      "N=10000 会不会卡死页面？",
    ],
    reveal:
      "估计 $\\hat P=M/N$，对独立伯努利模拟 $\\mathrm{SE}=\\sqrt{\\hat P(1-\\hat P)/N}$。增大 N 使 SE 按 $1/\\sqrt N$ 下降，但单条路径不必单调收敛。随机点必须真实抽样，不能写死答案。大 N 可分批计算。",
  },
  analysis: {
    problems: [
      "什么是随机模拟与蒙特卡洛？",
      "为何频率能估计概率？",
      "模拟次数、模拟误差如何度量？",
      "二维合格率如何模拟？",
    ],
    reasons: [
      "大数定律保证频率依概率靠近真概率。",
      "SE 给出估计的典型波动尺度。",
      "复杂区域用“数点”绕过难积分。",
      "理论值（若可算）与模拟值必须分列。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：圆周率估计示意",
        headers: ["N", "圆内点数 M", "估计 π=4M/N"],
        rows: [
          ["100", "78", "3.12"],
          ["1000", "785", "3.14"],
          ["10000", "7854", "3.1416"],
        ],
        note: "真实路径每次不同；表中为教学示意数量级。",
      },
      {
        title: "表 2：独立伯努利估计的标准误",
        headers: ["P̂", "N", "SE"],
        rows: [
          ["0.50", "100", "0.050"],
          ["0.50", "10000", "0.005"],
          ["0.90", "1000", "0.0095"],
        ],
      },
      {
        title: "表 3：长度×宽度合格（独立正态示例）",
        headers: ["项目", "设置"],
        rows: [
          ["长度", "N(100,1.2²)，合格 [97,103]"],
          ["宽度", "N(50,0.8²)，合格 [48,52]"],
          ["理论合格率", "P(L合格)×P(W合格)"],
        ],
      },
    ],
    observations: [
      "N 增大，估计通常更靠近真值，但中间可能回跳。",
      "SE 提供“大概还差多少”的尺度，不是保证误差上界。",
    ],
  },
  knowledge: [
    {
      id: "k69-1",
      title: "随机模拟",
      paragraphs: ["用计算机按已知随机机制生成样本，观察事件发生频率。"],
    },
    {
      id: "k69-2",
      title: "蒙特卡洛方法",
      paragraphs: ["把概率或积分写成期望，再用样本平均去估计。投点估 π 是经典例子。"],
    },
    {
      id: "k69-3",
      title: "为何能估计概率",
      paragraphs: ["指示变量的均值就是概率；大数定律让样本均值靠近期望。"],
    },
    {
      id: "k69-4",
      title: "模拟次数与误差",
      paragraphs: [
        "$\\hat P=M/N$，$\\mathrm{SE}=\\sqrt{\\hat P(1-\\hat P)/N}$。",
        "N 变 100 倍，SE 大约变为 1/10。",
      ],
    },
    {
      id: "k69-5",
      title: "实际应用",
      paragraphs: ["可靠度、排队、复杂公差域、风险情景——凡是抽样比积分更省事的地方。"],
      tip: { kind: "warn", text: "不要保证误差单调下降；不要把写死的常数当模拟结果。" },
    },
  ],
  derivations: [
    {
      title: "频率估计概率",
      steps: [
        { text: "指示变量：", tex: ["I_i=1_{\\text{第 }i\\text{ 次命中}}"] },
        { text: "估计：", tex: ["\\hat P=\\dfrac{M}{N}=\\bar I"] },
        { text: "标准误：", tex: ["\\mathrm{SE}=\\sqrt{\\dfrac{\\hat P(1-\\hat P)}{N}}"] },
      ],
      conclusion: "这与抛硬币估正面概率是同一套公式。",
    },
    {
      title: "正方形内切圆估 π",
      steps: [
        { text: "面积比：", tex: ["\\dfrac{\\pi r^2}{(2r)^2}=\\dfrac{\\pi}{4}"] },
        { text: "估计：", tex: ["\\hat\\pi=4\\cdot\\dfrac{M}{N}"] },
      ],
      conclusion: "圆内点比例估 π/4，再乘 4。",
    },
  ],
  formulas: [
    {
      title: "概率估计",
      latex: "\\hat P(A)=\\dfrac{M}{N}",
      symbols: [
        { symbol: "N", meaning: "总模拟次数" },
        { symbol: "M", meaning: "命中次数" },
      ],
      substitution: ["N=1000,\\ M=785", "\\hat P=0.785,\\ \\hat\\pi=3.14"],
      explanation: "用频率估计概率；π 估计再乘 4。",
    },
    {
      title: "估计标准误",
      latex: "\\mathrm{SE}=\\sqrt{\\dfrac{\\hat P(1-\\hat P)}{N}}",
      symbols: [{ symbol: "\\hat P", meaning: "当前概率估计" }],
      substitution: ["\\hat P=0.5,\\ N=10000", "\\mathrm{SE}=0.005"],
      explanation: "独立伯努利模拟下的典型波动尺度。",
    },
  ],
  figures: [
    {
      id: "pi-dartboard",
      title: "投点法示意",
      caption: "正方形内随机点，绿色在圆内、红色在圆外；比例用于估计 π。",
    },
    {
      id: "mc-error-vs-n",
      title: "估计误差与 SE 随 N 变化",
      caption: "绝对误差会抖动；SE 曲线整体随 N 下降。",
    },
  ],
  interactive: {
    id: "monteCarloLab",
    title: "互动实验：蒙特卡洛实验室",
    description: "三个实验：估 π、抛硬币、二维产品合格率。支持模拟 10/100/1000/10000 次（分批），显示散点、估计、理论与误差轨迹。",
  },
  cases: [
    {
      title: "复杂公差域",
      field: "尺寸链",
      scenario: "合格区不是矩形，解析积分困难。",
      steps: ["按尺寸分布抽样", "判断是否落在合格域", "用 M/N 估合格率并报告 SE"],
      result: "用模拟补上解析缺口。",
    },
    {
      title: "培训演示估 π",
      field: "培训",
      scenario: "用投点让新人理解“频率≈概率”。",
      steps: ["先跑 N=100 看波动", "再跑到 10000 看稳定"],
      result: "直观建立蒙特卡洛直觉。",
    },
  ],
  exercises: [
    {
      id: "e69-1",
      level: "basic",
      question: "N=1000，M=785，圆内比例估 π 得？",
      options: [
        { text: "3.14", note: "4×0.785=3.14。" },
        { text: "0.785", note: "未乘 4。" },
        { text: "785", note: "那是次数。" },
      ],
      correctIndex: 0,
      explanation: "π̂=4M/N=3.14。",
      verify: { expected: 3.14, display: "3.14" },
    },
    {
      id: "e69-2",
      level: "application",
      question: "P̂=0.5，N=100，SE 最接近？",
      options: [
        { text: "0.05", note: "√(0.25/100)=0.05。" },
        { text: "0.5", note: "未除以 √N。" },
        { text: "0.005", note: "那是 N=10000 量级。" },
      ],
      correctIndex: 0,
      explanation: "SE=√[0.5×0.5/100]=0.05。",
      verify: { expected: 0.05, display: "0.05" },
    },
    {
      id: "e69-3",
      level: "comprehensive",
      question: "要把 SE 缩小到原来的 1/10，N 大约需要？",
      options: [
        { text: "变为 100 倍", note: "SE∝1/√N。" },
        { text: "变为 10 倍", note: "只够缩小到约 0.316 倍。" },
        { text: "不变", note: "错误。" },
      ],
      correctIndex: 0,
      explanation: "1/√100=1/10。",
      verify: { expected: 100, display: "100倍" },
    },
  ],
  summary: {
    concepts: [
      "蒙特卡洛用随机抽样估计概率或积分。",
      "P̂=M/N，SE=√[P̂(1-P̂)/N]。",
      "增大 N 提高稳定性，但不保证路径单调。",
      "必须使用真实随机样本。",
    ],
    formulas: ["\\hat P=M/N", "\\mathrm{SE}=\\sqrt{\\hat P(1-\\hat P)/N}", "\\hat\\pi=4M/N"],
    conditions: ["抽样机制正确", "试验近似独立"],
    pitfalls: ["写死答案冒充模拟", "把一次回跳当成方法失败", "大 N 阻塞 UI 不批处理"],
  },
  next: {
    title: "第 70 课：概率收敛综合实验",
    reason: "把大数定律、CLT、正态近似与蒙特卡洛放进同一个综合实验室对照。",
    questions: ["LLN 与 CLT 各看什么？", "如何同时比较多种 n？", "综合实验如何设置合格范围？"],
  },
};
