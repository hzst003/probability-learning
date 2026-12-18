import type { Phase14LessonContent } from "../types";

export const lesson74: Phase14LessonContent = {
  id: 74,
  title: "统计量与抽样分布",
  english: "Statistics and Sampling Distributions",
  question: "同一条生产线，每次抽 10 件，样本平均长度为什么每次都不一样？",
  intro: {
    scenario:
      "同一条生产线，工艺稳定，产品长度的总体均值 $\\mu=100$ mm、总体标准差 $\\sigma=2$ mm。质检员每天抽 10 件：第一次样本平均 100.2 mm，第二次 99.8 mm，第三次 100.1 mm。车间主任担心：“是不是生产线不稳定？”",
    question: "为什么每次抽样得到的平均值都不一样？这种变化有多大才算正常？",
    thinking: [
      "每次抽到的 10 件产品是同一批吗？",
      "如果重复抽样 1000 次，1000 个样本均值会集中在哪里？",
      "抽 100 件而不是 10 件，样本均值会更稳定吗？稳定多少？",
    ],
    reveal:
      "每次抽到的是不同的 10 件产品，所以样本均值会随机变化——这是抽样本身的性质，不代表生产线出了问题。把成千上万次的样本均值画成直方图，就得到样本均值的抽样分布：它的中心在 $\\mu=100$，标准差为标准误 $\\mathrm{SE}=\\sigma/\\sqrt n=2/\\sqrt{10}\\approx0.632$ mm。100.2、99.8、100.1 与 100 的差距都远小于 0.632，完全正常。抽 100 件时 $\\mathrm{SE}=0.2$ mm，更稳定。",
  },
  goals: [
    "理解统计量是“由样本计算、不含未知参数的量”，并且它是随机的。",
    "能通过重复抽样的过程说明什么是样本均值的抽样分布。",
    "掌握标准误 $\\mathrm{SE}=\\sigma/\\sqrt n$ 的含义和计算。",
    "区分总体数据的分布与样本均值的抽样分布。",
  ],
  knowledge: [
    {
      id: "k74-1",
      title: "什么是统计量",
      paragraphs: [
        "只用样本数据就能算出来的量叫统计量。样本均值 $\\bar x$、样本方差 $s^2$、样本标准差 $s$ 都是统计量。",
        "因为样本是随机抽的，所以统计量也是随机的：换一个样本，它的值就会变。",
      ],
      tip: { kind: "warn", text: "$\\bar x-\\mu$ 不是统计量，因为它含有未知的 $\\mu$。" },
    },
    {
      id: "k74-2",
      title: "什么是抽样分布：重复抽样的六个步骤",
      paragraphs: ["抽样分布就是统计量在“重复抽样”下的分布。"],
      steps: {
        title: "从总体到抽样分布",
        lines: [
          "① 从总体中随机抽取 10 件产品",
          "② 计算这 10 件的平均长度",
          "③ 再抽取 10 件产品",
          "④ 再计算平均长度",
          "⑤ 重复 1000 次",
          "⑥ 把 1000 个样本均值画成直方图 → 样本均值的抽样分布",
        ],
      },
    },
    {
      id: "k74-3",
      title: "抽样分布的中心：总体均值",
      paragraphs: [
        "样本均值有时偏大、有时偏小，但不会总朝一个方向偏。1000 个样本均值的平均值会非常接近 $\\mu=100$。",
        "用数学语言说：$E(\\bar X)=\\mu$。",
      ],
    },
    {
      id: "k74-4",
      title: "抽样分布的宽度：标准误",
      paragraphs: [
        "样本均值的标准差叫标准误（Standard Error，SE）：$\\mathrm{SE}=\\sigma/\\sqrt n$。",
        "样本量较小时，样本均值波动通常较大；样本量增加时，标准误减小，抽样分布越来越集中在总体均值附近。",
        "简单数字例子：$\\sigma=2$，$n=4$ 时 $\\mathrm{SE}=2/2=1$；$n=100$ 时 $\\mathrm{SE}=2/10=0.2$。",
      ],
      terms: [
        { term: "SE", meaning: "样本均值的标准误" },
        { term: "$\\sigma$", meaning: "总体标准差（单件产品长度的波动）" },
        { term: "$n$", meaning: "样本数量" },
      ],
    },
    {
      id: "k74-5",
      title: "两个不同的分布",
      paragraphs: [
        "总体数据的分布：单件产品的长度分布，标准差 $\\sigma=2$ mm，范围大约 94～106 mm。",
        "样本均值的抽样分布：“10 件平均值”的分布，标准差 $\\mathrm{SE}\\approx0.632$ mm，范围大约 98～102 mm。",
      ],
      tip: { kind: "warn", text: "两者中心相同，宽度不同：抽样分布比总体分布窄 $\\sqrt n$ 倍。不要把它们混为一谈。" },
    },
  ],
  formulas: [
    {
      title: "样本均值的期望",
      latex: "E(\\bar X)=\\mu",
      symbols: [{ symbol: "\\mu", meaning: "总体均值" }],
      substitution: ["E(\\bar X)=100\\ \\text{mm}"],
      explanation: "抽样分布的中心就是总体均值。",
    },
    {
      title: "标准误",
      latex: "\\mathrm{SE}=\\dfrac{\\sigma}{\\sqrt n}",
      symbols: [
        { symbol: "\\mathrm{SE}", meaning: "样本均值的标准误" },
        { symbol: "\\sigma", meaning: "总体标准差" },
        { symbol: "n", meaning: "样本数量" },
      ],
      substitution: ["n=10:\\ 2/\\sqrt{10}\\approx0.632", "n=30:\\ 2/\\sqrt{30}\\approx0.365", "n=50:\\ 2/\\sqrt{50}\\approx0.283", "n=100:\\ 2/\\sqrt{100}=0.2"],
      explanation: "样本量变为 4 倍，标准误减半。",
    },
    {
      title: "抽样分布的近似形状",
      latex: "\\bar X\\sim N\\!\\left(\\mu,\\ \\dfrac{\\sigma^2}{n}\\right)",
      symbols: [],
      substitution: ["\\bar X\\sim N(100,\\ 0.632^2)\\quad(n=10)"],
      explanation: "总体为正态时严格成立；总体非正态但 $n$ 较大时由中心极限定理近似成立。",
    },
  ],
  derivations: [
    {
      title: "推导 $\\mathrm{Var}(\\bar X)=\\sigma^2/n$",
      steps: [
        { text: "样本均值是 $n$ 个独立样本值的平均：", tex: ["\\bar X=\\dfrac{1}{n}(X_1+X_2+\\cdots+X_n)"] },
        { text: "独立随机变量之和的方差等于方差之和：", tex: ["\\mathrm{Var}(X_1+\\cdots+X_n)=n\\sigma^2"] },
        { text: "常数 $1/n$ 提出来要平方：", tex: ["\\mathrm{Var}(\\bar X)=\\dfrac{1}{n^2}\\cdot n\\sigma^2=\\dfrac{\\sigma^2}{n}"] },
        { text: "开平方得到标准误：", tex: ["\\mathrm{SE}=\\sqrt{\\sigma^2/n}=\\dfrac{\\sigma}{\\sqrt n}"] },
      ],
      conclusion: "平均把单件的波动“抵消”了一部分，抵消程度与 $\\sqrt n$ 成正比。",
    },
    {
      title: "判断 100.2、99.8、100.1 是否正常",
      steps: [
        { text: "$n=10$ 的标准误：", tex: ["\\mathrm{SE}=2/\\sqrt{10}\\approx0.632"] },
        { text: "约 95% 的样本均值落在 $\\mu\\pm2\\,\\mathrm{SE}$ 内：", tex: ["100\\pm2\\times0.632=[98.74,\\ 101.26]"] },
        { text: "三次结果都在区间内：", tex: ["100.2,\\ 99.8,\\ 100.1\\in[98.74,\\ 101.26]"] },
      ],
      conclusion: "这些差异完全可以用抽样波动解释，不需要怀疑生产线。",
    },
  ],
  data: {
    tables: [
      {
        title: "表 1：不同样本量的标准误（σ = 2 mm）",
        headers: ["样本量 $n$", "$\\sqrt n$", "$\\mathrm{SE}=2/\\sqrt n$", "约 95% 范围 $100\\pm2\\mathrm{SE}$"],
        rows: [
          ["10", "3.162", "0.632", "98.74 ～ 101.26"],
          ["30", "5.477", "0.365", "99.27 ～ 100.73"],
          ["50", "7.071", "0.283", "99.43 ～ 100.57"],
          ["100", "10.000", "0.200", "99.60 ～ 100.40"],
        ],
        highlightRows: [0, 3],
        note: "样本量从 10 增加到 100，标准误从 0.632 降为 0.2，约为原来的 $1/\\sqrt{10}$。",
      },
      {
        title: "表 2：总体分布与抽样分布的区别",
        headers: ["", "总体数据的分布", "样本均值的抽样分布（$n=10$）"],
        rows: [
          ["描述对象", "单件产品长度", "10 件产品的平均长度"],
          ["中心", "$\\mu=100$", "$\\mu=100$"],
          ["标准差", "$\\sigma=2$", "$\\mathrm{SE}\\approx0.632$"],
          ["约 95% 范围", "96 ～ 104", "98.74 ～ 101.26"],
        ],
      },
    ],
    observations: [
      "抽样分布与总体分布中心相同，但宽度只有 $1/\\sqrt n$。",
      "标准误随 $n$ 增大而减小，但减小得越来越慢。",
      "一次抽样的结果偏离 $\\mu$ 一两个标准误是正常的。",
    ],
  },
  figures: [
    {
      id: "population-vs-sampling-dist",
      title: "总体分布 vs 样本均值的抽样分布",
      caption:
        "灰线是单件产品长度 $N(100,2^2)$ 的密度，橙线是 $n=10$ 时样本均值 $N(100,0.632^2)$ 的密度，浅蓝柱是实际重复抽样 2000 次得到的样本均值分布。抽样分布明显更窄。",
    },
    {
      id: "se-vs-n",
      title: "标准误随样本量下降",
      caption: "$\\mathrm{SE}=2/\\sqrt n$：$n=4$ 时为 1，$n=16$ 时为 0.5，$n=100$ 时为 0.2。样本量每变为 4 倍，标准误减半。",
    },
  ],
  interactive: {
    id: "samplingDistributionLab",
    title: "抽样分布模拟器",
    description:
      "总体均值 100 mm、总体标准差 2 mm。选择样本数量（10 / 30 / 50 / 100）和重复抽样次数（100 / 500 / 1000 / 5000），点击「开始模拟」：程序每次生成随机样本、计算样本均值、保存并更新直方图。也可以「只抽一次」观察单个样本。最后运行样本量对比，验证 $\\mathrm{SE}=\\sigma/\\sqrt n$。",
    steps: ["选择样本数量 $n$", "选择重复次数", "点击「开始模拟」", "切换 $n$ 观察直方图宽窄", "运行样本量对比"],
  },
  analysis: {
    observations: [
      "直方图随着抽样次数增加逐渐呈现钟形，中心在 100 附近。",
      "“样本均值的平均值”非常接近总体均值 100。",
      "“样本均值的标准差（实测）”接近理论标准误 $\\sigma/\\sqrt n$。",
      "$n$ 从 10 增加到 100，直方图明显变窄。",
    ],
    cautions: [
      "总体数据的分布和样本均值的抽样分布不是同一个分布。",
      "抽样次数（重复多少次）影响直方图是否平滑；样本数量 $n$ 才决定抽样分布的宽度。",
      "现实中通常只能抽一次样本，抽样分布是帮助我们理解“这一次结果可能偏多少”的理论工具。",
    ],
  },
  exercises: [
    {
      id: "e74-1",
      level: "basic",
      question: "总体标准差 $\\sigma=2$ mm，样本数量 $n=16$，样本均值的标准误是多少？",
      options: [
        { text: "0.5 mm", note: "$2/\\sqrt{16}=2/4=0.5$，正确。" },
        { text: "0.125 mm", note: "误用 $\\sigma/n$。" },
        { text: "2 mm", note: "这是总体标准差。" },
      ],
      correctIndex: 0,
      explanation: "$\\mathrm{SE}=\\sigma/\\sqrt n=2/4=0.5$ mm。",
      verify: { expected: 0.5, display: "0.5" },
    },
    {
      id: "e74-2",
      level: "application",
      question: "要使样本均值的标准误减半，样本数量需要变为原来的几倍？",
      options: [
        { text: "4 倍", note: "$\\sigma/\\sqrt{4n}=\\tfrac12\\cdot\\sigma/\\sqrt n$，正确。" },
        { text: "2 倍", note: "2 倍只能让 SE 变为原来的 $1/\\sqrt2\\approx0.71$。" },
        { text: "1/2 倍", note: "样本变少，SE 反而变大。" },
      ],
      correctIndex: 0,
      explanation: "标准误与 $\\sqrt n$ 成反比，减半需要 $\\sqrt n$ 翻倍，即 $n$ 变为 4 倍。",
      verify: { expected: 4, display: "4" },
    },
    {
      id: "e74-3",
      level: "comprehensive",
      question: "$\\mu=100$、$\\sigma=2$、$n=25$。样本均值落在 $[99.2,\\,100.8]$ 内的概率约为多少？",
      options: [
        { text: "约 95%", note: "$\\mathrm{SE}=0.4$，区间为 $\\mu\\pm2\\mathrm{SE}$，约 95%，正确。" },
        { text: "约 68%", note: "那是 $\\mu\\pm1\\mathrm{SE}$。" },
        { text: "约 31%", note: "误把 $\\sigma=2$ 当成样本均值的标准差。" },
      ],
      correctIndex: 0,
      explanation: "$\\mathrm{SE}=2/5=0.4$，$0.8=2\\,\\mathrm{SE}$，正态分布下约 95%。",
      verify: { expected: 0.95, display: "95%" },
    },
  ],
  summary: {
    concepts: [
      "统计量由样本计算，本身是随机变量。",
      "抽样分布：统计量在重复抽样下的分布。",
      "样本均值的抽样分布中心为 $\\mu$，标准误 $\\sigma/\\sqrt n$。",
      "总体分布 ≠ 抽样分布。",
    ],
    formulas: ["E(\\bar X)=\\mu", "\\mathrm{SE}=\\dfrac{\\sigma}{\\sqrt n}", "\\bar X\\sim N\\!\\left(\\mu,\\dfrac{\\sigma^2}{n}\\right)"],
    conditions: ["样本随机且相互独立", "正态近似要求总体正态或 $n$ 较大"],
    pitfalls: ["把 $\\sigma$ 当作样本均值的波动", "混淆重复次数与样本数量", "看到样本均值变化就怀疑过程异常"],
  },
  next: {
    title: "第 75 课：参数估计",
    reason: "既然知道了样本均值围绕 $\\mu$ 波动、波动大小为 $\\sigma/\\sqrt n$，就可以正式用样本均值去估计未知的总体平均尺寸。",
    questions: ["什么是点估计？", "估计误差有多大？", "样本量如何影响估计的稳定性？"],
  },
};
