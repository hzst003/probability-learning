import type { Phase12LessonContent } from "../types";

export const lesson65: Phase12LessonContent = {
  id: 65,
  title: "样本均值",
  english: "Sample Mean",
  question: "100件产品的平均尺寸是多少？",
  intro: {
    scenario:
      "一批 100 件轴已经确认来自稳定工序，可以看成 IID，单件直径的均值 $\\mu=100\\,\\text{mm}$、标准差 $\\sigma=2\\,\\text{mm}$。质检员不报告每一件，而报告这 100 件的平均尺寸 $\\bar X$。车间的问题有三层：这个平均在理论上对准哪里？它自己还会晃多少？如果客户要求平均的典型误差减半，件数要加到多少？只说“多抽一些更准”不够，需要把期望、方差和标准误算出来。",
    question:
      "样本均值 $\\bar X_n$ 的期望、方差和标准误分别是什么？$n=100$、$\\sigma=2\\,\\text{mm}$ 时，100 件平均尺寸的标准误是多少？",
    thinking: [
      "100 件加总再除以 100，期望会不会偏离单件的 100 mm？",
      "单件方差是 4，平均的方差是不是也是 4，或者是 $4/100$？",
      "标准误和标准差差在哪里？一个描述单件，一个描述平均，对吗？",
      "标准误从 0.2 mm 降到 0.1 mm，件数是翻倍还是翻成 4 倍？",
    ],
    reveal:
      "在 IID 且 $E(X_i)=\\mu$、$\\mathrm{Var}(X_i)=\\sigma^2$ 时，$E(\\bar X_n)=\\mu$，$\\mathrm{Var}(\\bar X_n)=\\sigma^2/n$，标准误 $\\mathrm{SE}=\\sigma/\\sqrt n$。因此 100 件平均尺寸的期望仍是 100 mm，方差是 $4/100=0.04$，标准误是 $2/\\sqrt{100}=0.2\\,\\text{mm}$。单件典型波动 2 mm，100 件平均的典型波动只有 0.2 mm，缩小到 $1/10$。标准误与 $\\sqrt n$ 成反比：要再缩小一半，件数要从 100 增到 400。",
  },
  analysis: {
    problems: [
      "样本均值的定义是什么？它和上一课的 IID 样本是什么关系？",
      "为什么 $E(\\bar X_n)=\\mu$，而方差变成 $\\sigma^2/n$？",
      "标准误 $\\sigma/\\sqrt n$ 怎样解释 100 件平均尺寸的波动？",
      "给定目标标准误，怎样反解需要的件数？",
    ],
    reasons: [
      "$\\bar X_n=(X_1+\\cdots+X_n)/n$。IID 保证每一件共享 $\\mu$ 和 $\\sigma^2$，并且总和的方差没有协方差交叉项。没有 IID，下面三个公式不能同时照搬。",
      "期望是线性的，除以常数 $n$ 之后 $E(\\bar X_n)=\\mu$，所以平均尺寸是无偏的：它不系统性地偏大或偏小。方差遇到除以 $n$，要除以 $n^2$，再乘上总和方差 $n\\sigma^2$，剩下 $\\sigma^2/n$。",
      "标准差是方差的平方根。平均的标准差就叫标准误，$\\mathrm{SE}=\\sqrt{\\sigma^2/n}=\\sigma/\\sqrt n$。$\\sigma=2$、$n=100$ 时 $\\mathrm{SE}=0.2\\,\\text{mm}$。它是“平均”的尺度，不是单件的尺度。",
      "$\\mathrm{SE}$ 减半相当于 $\\sqrt n$ 翻倍，$n$ 变为 4 倍。$0.2\\to 0.1$ 时 $n$ 从 100 变为 400。件数与标准误的平方成反比。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：先用 5 件看样本均值怎么算（理论仍是 $\\mu=100$，$\\sigma=2$）",
        headers: ["件号", "直径 $x_i$（mm）", "与样本均值 100.4 的差", "差的平方"],
        rows: [
          ["1", "100.8", "+0.4", "0.16"],
          ["2", "99.4", "−1.0", "1.00"],
          ["3", "101.1", "+0.7", "0.49"],
          ["4", "98.6", "−1.8", "3.24"],
          ["5", "102.1", "+1.7", "2.89"],
          ["合计", "502.0", "0", "7.78"],
        ],
        highlightRows: [5],
        note: "样本均值 $\\bar x=502.0/5=100.4\\,\\text{mm}$。5 件太少，100.4 离 100 还有 0.4 mm；单件标准误的理论值是 $2/\\sqrt{5}\\approx 0.89\\,\\text{mm}$，0.4 mm 的偏差并不意外。",
      },
      {
        title: "表 2：100 件平均的三个理论数（$\\mu=100$，$\\sigma=2$，$n=100$）",
        headers: ["量", "公式", "计算", "结果"],
        rows: [
          ["期望 $E(\\bar X)$", "$\\mu$", "直接等于单件均值", "100 mm"],
          ["方差 $\\mathrm{Var}(\\bar X)$", "$\\sigma^2/n$", "$4/100$", "0.04"],
          ["标准误 $\\mathrm{SE}$", "$\\sigma/\\sqrt n$", "$2/\\sqrt{100}=2/10$", "0.2 mm"],
          ["单件标准差（对照）", "$\\sigma$", "不除以 $\\sqrt n$", "2 mm"],
        ],
        highlightRows: [1, 2],
        note: "若这 100 件的直径之和为 10023 mm，则实现出来的平均是 $10023/100=100.23$ mm，比 100 高 0.23 mm，大约是 $0.23/0.2=1.15$ 个标准误，仍是常见波动。",
      },
      {
        title: "表 3：标准误和方差怎样随件数变化（$\\sigma=2\\,\\text{mm}$）",
        headers: ["件数 $n$", "$\\sqrt n$", "标准误 $\\sigma/\\sqrt n$（mm）", "方差 $\\sigma^2/n$"],
        rows: [
          ["1", "1", "2.00", "4.00"],
          ["4", "2", "1.00", "1.00"],
          ["16", "4", "0.50", "0.25"],
          ["25", "5", "0.40", "0.16"],
          ["100", "10", "0.20", "0.04"],
          ["400", "20", "0.10", "0.01"],
        ],
        highlightRows: [4, 5],
        note: "$n$ 变为 4 倍，标准误变为 $1/2$：1→4 时 2.00→1.00，25→100 时 0.40→0.20，100→400 时 0.20→0.10。方差则变为 $1/4$。",
      },
      {
        title: "表 4：重复抽取“100 件平均”时，平均的分布更窄",
        headers: ["统计对象", "中心", "理论标准差", "大致范围（中心 $\\pm 2$ 个标准差）"],
        rows: [
          ["单件直径 $X_i$", "100 mm", "2 mm", "约 96 mm 到 104 mm"],
          ["100 件的平均 $\\bar X$", "100 mm", "0.2 mm", "约 99.6 mm 到 100.4 mm"],
        ],
        note: "“$\\pm 2$ 个标准差”在这里只用来对比宽窄，不是正态概率的正式结论。正式把 $\\bar X$ 近似成正态分布，是下一课的中心极限定理。表中的对比已经说明：直方图若画的是许多次 $\\bar X$，会比单件直方图窄 10 倍，中心仍在 100。",
      },
    ],
    observations: [
      "5 件样本的平均是 $502/5=100.4\\,\\text{mm}$，用来演示算法；决策用的波动尺度要用理论标准误，而不是这一次的 0.4 mm。",
      "100 件时 $E(\\bar X)=100$，$\\mathrm{Var}(\\bar X)=0.04$，$\\mathrm{SE}=0.2\\,\\text{mm}$。",
      "单件标准差 2 mm 是平均标准误 0.2 mm 的 10 倍，倍数正好是 $\\sqrt{100}$。",
      "把标准误再减半到 0.1 mm，需要 400 件，而不是 200 件。",
    ],
  },
  knowledge: [
    {
      id: "k65-1",
      title: "样本均值就是总和除以件数",
      paragraphs: [
        "设 $X_1,\\ldots,X_n$ 是 $n$ 件产品的尺寸，样本均值定义为 $\\bar X_n=(X_1+\\cdots+X_n)/n$。100 件就是把 100 个直径相加，再除以 100。",
        "它是一个随机变量：换一批 100 件，平均会变。表 2 里 100.23 mm 只是一次实现。理论关心的是这个随机变量的期望和方差。",
      ],
      terms: [
        { term: "$\\bar X_n$", meaning: "样本均值，也写作 $\\bar X$" },
        { term: "实现值 $\\bar x$", meaning: "某一批具体算出来的平均数，例如 100.23 或 100.4" },
      ],
    },
    {
      id: "k65-2",
      title: "期望不变：$E(\\bar X)=\\mu$",
      paragraphs: [
        "期望对加法和乘常数都线性。IID 时每一件 $E(X_i)=\\mu$，所以",
        "$E(\\bar X_n)=\\dfrac{1}{n}\\big(E(X_1)+\\cdots+E(X_n)\\big)=\\dfrac{n\\mu}{n}=\\mu$。",
        "100 件平均尺寸的期望仍是 100 mm。平均不会因为“除以 100”而产生系统性偏差。这叫无偏：多次重复这种 100 件抽检，各次平均的平均值对准 $\\mu$。",
      ],
      tip: {
        kind: "hint",
        text: "无偏说的是期望，不是某一次的 $\\bar x$ 正好等于 100。100.23 与 100.4 都没有否定 $E(\\bar X)=100$。",
      },
    },
    {
      id: "k65-3",
      title: "方差缩小：$\\mathrm{Var}(\\bar X)=\\sigma^2/n$",
      paragraphs: [
        "独立时 $\\mathrm{Var}(X_1+\\cdots+X_n)=n\\sigma^2$。常数 $1/n$ 提到方差外面要平方：",
        "$\\mathrm{Var}(\\bar X_n)=\\dfrac{1}{n^2}\\cdot n\\sigma^2=\\dfrac{\\sigma^2}{n}$。",
        "$\\sigma=2$、$n=100$ 时，$\\mathrm{Var}(\\bar X)=4/100=0.04$。方差的单位是 $\\text{mm}^2$，0.04 不要和 0.2 mm 直接比大小。",
      ],
    },
    {
      id: "k65-4",
      title: "标准误：$\\mathrm{SE}=\\sigma/\\sqrt n$",
      paragraphs: [
        "标准误是样本均值的标准差，也就是方差的平方根：$\\mathrm{SE}(\\bar X_n)=\\sigma/\\sqrt n$。",
        "代入得 $2/\\sqrt{100}=0.2\\,\\text{mm}$。单件用 $\\sigma=2\\,\\text{mm}$ 描述“一件产品离开 100 有多远”；标准误用 0.2 mm 描述“100 件的平均离开 100 有多远”。两个数都叫分散程度，对象不同。",
      ],
      terms: [
        { term: "$\\sigma$", meaning: "单件标准差，本课为 2 mm" },
        { term: "$\\mathrm{SE}$", meaning: "标准误 $\\sigma/\\sqrt n$，描述 $\\bar X$ 的波动" },
      ],
      tip: {
        kind: "warn",
        text: "不要把标准误算成 $\\sigma/n=2/100=0.02$。方差才除以 $n$，标准差除以 $\\sqrt n$。差一个平方根，100 件时会差 10 倍。",
      },
    },
    {
      id: "k65-5",
      title: "件数怎样买到更小的标准误",
      paragraphs: [
        "由 $\\mathrm{SE}=\\sigma/\\sqrt n$ 得 $n=(\\sigma/\\mathrm{SE})^2$。目标标准误 0.1 mm、$\\sigma=2$ 时，$n=(2/0.1)^2=400$。",
        "表 3 的每一行都符合这条曲线。标准误对件数是平方根关系：感觉上“再准一倍”，预算上要准备 4 倍的测量量。从 400 件再降到 0.05 mm，则需要 1600 件。",
      ],
    },
    {
      id: "k65-6",
      title: "直方图：单件宽，平均窄",
      paragraphs: [
        "若反复抽取“1 件”，直方图的中心在 100、宽度由 $\\sigma=2$ 决定。若反复抽取“100 件并计算平均”，这些平均构成新的直方图：中心仍然在 100，宽度由 $\\mathrm{SE}=0.2$ 决定。",
        "大数定律说后面这个直方图会越来越挤向 100；本课算出挤拢的尺度就是 $\\sigma/\\sqrt n$。直方图最终像不像正态钟形，留给下一课。",
      ],
    },
  ],
  derivations: [
    {
      title: "5 件样本的平均数",
      steps: [
        { text: "五个直径：100.8、99.4、101.1、98.6、102.1。", tex: ["\\sum x_i=100.8+99.4+101.1+98.6+102.1=502.0"] },
        { text: "样本均值：", tex: ["\\bar x=\\dfrac{502.0}{5}=100.4"] },
        { text: "与理论中心的差：", tex: ["|100.4-100|=0.4"] },
        { text: "这 5 件的理论标准误：", tex: ["\\dfrac{\\sigma}{\\sqrt{5}}=\\dfrac{2}{\\sqrt{5}}\\approx 0.894"] },
      ],
      conclusion: "100.4 mm 是一次小样本的实现。0.4 mm 的偏差小于一个标准误 0.89 mm，和 $E(\\bar X)=100$ 不冲突。",
    },
    {
      title: "$E(\\bar X_n)=\\mu$ 的推导",
      steps: [
        { text: "从定义出发：", tex: ["\\bar X_n=\\dfrac{1}{n}\\sum_{i=1}^{n}X_i"] },
        { text: "期望线性，且 $E(X_i)=\\mu$：", tex: ["E(\\bar X_n)=\\dfrac{1}{n}\\sum_{i=1}^{n}\\mu=\\dfrac{n\\mu}{n}=\\mu"] },
        { text: "代入产线数字：", tex: ["E(\\bar X_{100})=100"] },
      ],
      conclusion: "100 件的平均尺寸没有系统偏差，期望就是目标均值 100 mm。",
    },
    {
      title: "方差 $\\sigma^2/n$ 与标准误 0.2 mm",
      steps: [
        { text: "IID 下总和的方差：", tex: ["\\mathrm{Var}\\!\\left(\\sum_{i=1}^{n}X_i\\right)=n\\sigma^2"] },
        { text: "除以 $n$ 之后：", tex: ["\\mathrm{Var}(\\bar X_n)=\\dfrac{1}{n^2}\\cdot n\\sigma^2=\\dfrac{\\sigma^2}{n}"] },
        { text: "$\\sigma^2=4$，$n=100$：", tex: ["\\mathrm{Var}(\\bar X_{100})=\\dfrac{4}{100}=0.04"] },
        { text: "开平方得到标准误：", tex: ["\\mathrm{SE}=\\sqrt{0.04}=0.2=\\dfrac{2}{\\sqrt{100}}"] },
      ],
      conclusion: "100 件平均尺寸的方差是 0.04 mm$^2$，标准误是 0.2 mm。单件标准差 2 mm 被 $\\sqrt{100}=10$ 除过一次。",
    },
    {
      title: "要把标准误降到 0.1 mm，需要多少件",
      steps: [
        { text: "由 $\\mathrm{SE}=\\sigma/\\sqrt n$ 解出 $n$：", tex: ["n=\\left(\\dfrac{\\sigma}{\\mathrm{SE}}\\right)^2"] },
        { text: "代入 $\\sigma=2$、$\\mathrm{SE}=0.1$：", tex: ["n=\\left(\\dfrac{2}{0.1}\\right)^2=20^2=400"] },
        { text: "核对：$n=400$ 时", tex: ["\\mathrm{SE}=\\dfrac{2}{\\sqrt{400}}=\\dfrac{2}{20}=0.1"] },
      ],
      conclusion: "标准误减半，件数变为 4 倍：100 件的 0.2 mm 对应到 400 件的 0.1 mm。方差则从 0.04 降到 $4/400=0.01$。",
    },
    {
      title: "一次 100 件抽检落在几个标准误之外",
      intro: "某批 100 件直径之和为 10023 mm。",
      steps: [
        { text: "样本均值：", tex: ["\\bar x=\\dfrac{10023}{100}=100.23"] },
        { text: "离开期望的距离：", tex: ["100.23-100=0.23"] },
        { text: "折合成标准误的倍数：", tex: ["\\dfrac{0.23}{0.2}=1.15"] },
      ],
      conclusion: "这次平均比 100 mm 高 1.15 个标准误。知道“差了几个标准误”之后，下一步才能讨论这个差距算不算异常；那需要 $\\bar X$ 的分布形状，也就是中心极限定理。",
    },
  ],
  formulas: [
    {
      title: "样本均值",
      latex: "\\bar X_n=\\dfrac{1}{n}\\sum_{i=1}^{n}X_i",
      symbols: [
        { symbol: "X_i", meaning: "第 $i$ 件产品的尺寸" },
        { symbol: "n", meaning: "件数。本课重点是 100" },
      ],
      substitution: ["\\dfrac{502.0}{5}=100.4", "\\dfrac{10023}{100}=100.23"],
      explanation: "先求和，再除以件数。5 件与 100 件用的是同一个定义。",
    },
    {
      title: "样本均值的期望",
      latex: "E(\\bar X_n)=\\mu",
      symbols: [
        { symbol: "\\mu", meaning: "单件均值，也是总体均值" },
      ],
      substitution: ["\\mu=100", "E(\\bar X_{100})=100"],
      explanation: "IID 时平均尺寸无偏，期望仍是 100 mm。",
    },
    {
      title: "样本均值的方差",
      latex: "\\mathrm{Var}(\\bar X_n)=\\dfrac{\\sigma^2}{n}",
      symbols: [
        { symbol: "\\sigma^2", meaning: "单件方差。$\\sigma=2$ 时为 4" },
      ],
      substitution: ["\\dfrac{2^2}{100}=\\dfrac{4}{100}=0.04"],
      explanation: "独立同方差时，平均的方差是单件方差除以件数。",
    },
    {
      title: "标准误",
      latex: "\\mathrm{SE}(\\bar X_n)=\\dfrac{\\sigma}{\\sqrt n}",
      symbols: [
        { symbol: "\\mathrm{SE}", meaning: "$\\bar X_n$ 的标准差" },
      ],
      substitution: ["\\dfrac{2}{\\sqrt{100}}=0.2", "\\dfrac{2}{\\sqrt{400}}=0.1"],
      explanation: "100 件平均尺寸的标准误是 0.2 mm；400 件时是 0.1 mm。",
    },
    {
      title: "由目标标准误反解件数",
      latex: "n=\\left(\\dfrac{\\sigma}{\\mathrm{SE}}\\right)^2",
      symbols: [
        { symbol: "\\mathrm{SE}", meaning: "希望达到的标准误" },
      ],
      substitution: ["n=\\left(\\dfrac{2}{0.1}\\right)^2=400"],
      explanation: "标准误减半，件数乘四。公式给出的是理论件数，实际还要取整。",
    },
  ],
  figures: [
    {
      id: "sample-mean-hist",
      title: "单件直方图与样本均值直方图",
      caption:
        "浅色直方图是反复抽取的单件直径，中心 100 mm，分散程度 $\\sigma=2\\,\\text{mm}$。深色直方图是反复计算的“100 件平均”，中心同样在 100 mm，分散程度只有标准误 0.2 mm。两幅直方图用同一条数轴：单件常常落到 96–104 mm，而 100 件平均绝大多数挤在 99.6–100.4 mm 附近。",
    },
    {
      id: "se-vs-n",
      title: "标准误随件数下降",
      caption:
        "横轴是件数 $n$，纵轴是标准误 $\\sigma/\\sqrt n$（$\\sigma=2\\,\\text{mm}$）。曲线经过 $(1,\\,2)$、$(4,\\,1)$、$(100,\\,0.2)$、$(400,\\,0.1)$。下降先快后慢：$n$ 从 1 到 4，标准误就少掉 1 mm；从 100 再往上，每再减 0.1 mm 都要成倍增加件数。图上用竖线标出本课的工作点 $n=100$、$\\mathrm{SE}=0.2$。",
    },
  ],
  interactive: {
    id: "sampleMeanLab",
    title: "互动实验：100 件的平均尺寸",
    description:
      "设定单件均值 $\\mu$（默认 100 mm）、标准差 $\\sigma$（默认 2 mm）和件数 $n$（默认 100）。每次实验生成一组 IID 样本，计算 $\\bar x$，并在数轴上同时标出这次平均、理论中心 $\\mu$ 和 $\\pm\\mathrm{SE}$。侧栏固定显示三个理论值：$E(\\bar X)=\\mu$、$\\mathrm{Var}(\\bar X)=\\sigma^2/n$、$\\mathrm{SE}=\\sigma/\\sqrt n$。重复实验可以累积 $\\bar x$ 的直方图，与单件直方图对照。拖动 $n$ 时，标准误曲线上的当前点跟着移动；把目标标准误设为 0.1，实验会标出所需件数 $(\\sigma/\\mathrm{SE})^2$。",
  },
  cases: [
    {
      title: "报告 100 件的平均轴径",
      field: "工业生产",
      scenario: "稳定工序，$\\mu=100\\,\\text{mm}$，$\\sigma=2\\,\\text{mm}$，本批抽满 100 件，直径之和 10023 mm。",
      steps: [
        "平均尺寸 $\\bar x=10023/100=100.23\\,\\text{mm}$。",
        "理论期望 $E(\\bar X)=100$，方差 $4/100=0.04$，标准误 $2/10=0.2\\,\\text{mm}$。",
        "0.23 mm 约为 1.15 个标准误。报告里同时给出 100.23 mm 和标准误 0.2 mm，避免把平均的精度说成单件的 $\\pm 2\\,\\text{mm}$。",
      ],
      result: "100 件平均尺寸的一次结果是 100.23 mm，它的理论波动尺度是 0.2 mm，不是 2 mm。",
    },
    {
      title: "把平均的误差预算减半",
      field: "抽样设计",
      scenario: "客户要求平均尺寸的标准误不超过 0.1 mm，单件标准差仍按 2 mm 估计。",
      steps: [
        "由 $n=(\\sigma/\\mathrm{SE})^2=(2/0.1)^2=400$。",
        "现有 100 件只能提供 0.2 mm 的标准误，件数需要变为 4 倍。",
        "若测量成本不允许 400 件，就只能放宽标准误，或者先把单件的 $\\sigma$ 从工艺上降下来。",
      ],
      result: "标准误与 $\\sqrt n$ 成反比。减半精度的正确预算是 400 件。",
    },
    {
      title: "用 5 件试算，但不用 5 件做结论",
      field: "首件检验",
      scenario: "开班先抽 5 件：100.8、99.4、101.1、98.6、102.1 mm，得到平均 100.4 mm。",
      steps: [
        "核对求和 502.0、除以 5 得 100.4，计算过程正确。",
        "理论标准误 $2/\\sqrt{5}\\approx 0.89\\,\\text{mm}$，0.4 mm 的偏差落在一个标准误以内。",
        "若要达到 0.2 mm 的标准误，仍需把样本量加到 100，而不是根据这 5 件修改 $\\mu$。",
      ],
      result: "小样本可以练习样本均值的定义。它的标准误大约 0.9 mm，远大于 100 件时的 0.2 mm。",
    },
  ],
  exercises: [
    {
      id: "e65-1",
      level: "basic",
      question: "100 件轴径 IID，单件期望 $\\mu=100\\,\\text{mm}$。样本均值的期望 $E(\\bar X)$ 等于多少？",
      options: [
        { text: "100", note: "$E(\\bar X)=\\mu=100$，平均不改变期望，正确。" },
        { text: "1", note: "除以 $n=100$ 影响的是一次实现的算法，不会把期望变成 1。" },
        { text: "0.2", note: "0.2 是标准误 $\\sigma/\\sqrt n$，不是期望。" },
      ],
      correctIndex: 0,
      explanation: "$E(\\bar X_n)=\\mu$。因此 100 件平均尺寸的期望仍是 100 mm。",
      verify: { expected: 100, display: "100" },
    },
    {
      id: "e65-2",
      level: "application",
      question: "单件标准差 $\\sigma=2\\,\\text{mm}$，抽 $n=100$ 件。样本均值的标准误 $\\sigma/\\sqrt n$ 是多少（单位 mm）？",
      options: [
        { text: "0.2", note: "$\\sqrt{100}=10$，$2/10=0.2$，正确。" },
        { text: "0.02", note: "若误用 $\\sigma/n=2/100$，会得到 0.02。标准误除的是 $\\sqrt n$，不是 $n$。" },
        { text: "0.04", note: "0.04 是方差 $\\sigma^2/n=4/100$。标准误还要开平方，$\\sqrt{0.04}=0.2$。" },
      ],
      correctIndex: 0,
      explanation: "$\\mathrm{SE}=\\sigma/\\sqrt n=2/\\sqrt{100}=0.2\\,\\text{mm}$。对应的方差是 $0.2^2=0.04=\\sigma^2/n$。",
      verify: { expected: 0.2, display: "0.2" },
    },
    {
      id: "e65-3",
      level: "comprehensive",
      question: "仍设 $\\sigma=2\\,\\text{mm}$。若要求样本均值的标准误降到 $0.1\\,\\text{mm}$，至少需要多少件？",
      options: [
        { text: "400", note: "$n=(2/0.1)^2=400$，正确。标准误减半，件数变为 4 倍。" },
        { text: "200", note: "200 只是把 100 翻倍。标准误与 $\\sqrt n$ 成反比，减半要 4 倍件数。" },
        { text: "100", note: "$n=100$ 时标准误是 0.2 mm，还没有降到 0.1 mm。" },
      ],
      correctIndex: 0,
      explanation: "$n=(\\sigma/\\mathrm{SE})^2=(2/0.1)^2=400$。核对：$2/\\sqrt{400}=0.1$。此时方差为 $4/400=0.01$。",
      verify: { expected: 400, display: "400" },
    },
  ],
  summary: {
    concepts: [
      "样本均值 $\\bar X_n=(X_1+\\cdots+X_n)/n$，是一批产品平均尺寸的随机变量。",
      "IID 时 $E(\\bar X_n)=\\mu$。100 件平均的期望仍是 100 mm。",
      "$\\mathrm{Var}(\\bar X_n)=\\sigma^2/n$。$\\sigma=2$、$n=100$ 时方差为 0.04。",
      "标准误 $\\mathrm{SE}=\\sigma/\\sqrt n$。100 件时是 0.2 mm，是单件标准差的 $1/10$。",
      "标准误减半需要 4 倍件数：0.2 mm 对应 100 件，0.1 mm 对应 400 件。",
    ],
    formulas: [
      "E(\\bar X_n)=\\mu=100",
      "\\mathrm{Var}(\\bar X_n)=\\dfrac{\\sigma^2}{n}=\\dfrac{4}{100}=0.04",
      "\\mathrm{SE}(\\bar X_n)=\\dfrac{\\sigma}{\\sqrt n}=\\dfrac{2}{\\sqrt{100}}=0.2",
    ],
    conditions: [
      "三个公式使用 IID，并且单件方差 $\\sigma^2$ 有限。",
      "$\\sigma$ 在本课按已知的过程标准差 2 mm 使用。若 $\\sigma$ 也要由样本估计，标准误的估计会再多一层不确定性。",
      "漂移或公共误差存在时，先回到第 64 课，不要直接套 $\\sigma/\\sqrt n$。",
    ],
    pitfalls: [
      "把标准误算成 $\\sigma/n$，得到 0.02 而不是 0.2。",
      "把方差 0.04 与标准误 0.2 当成同一个数。",
      "用某一次的 $\\bar x-\\mu$（例如 0.23 或 0.4）代替理论标准误。",
      "以为标准误减半只需把件数翻倍。正确倍数是 4。",
    ],
  },
  next: {
    title: "第 66 课：中心极限定理",
    reason: "现在已经知道 100 件平均的中心是 $\\mu$、标准误是 $\\sigma/\\sqrt n$。下一课说明：只要件数足够多，$\\bar X$ 的分布还会近似变成正态，即使单件本身不是正态。有了形状，才能把“1.15 个标准误”换成概率。",
    questions: ["为什么大量 IID 的平均会接近钟形？", "单件不是正态时，样本均值也能近似正态吗？", "怎样用标准误把 $\\bar X$ 标准化后再查概率？"],
  },
};
