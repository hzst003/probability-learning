import type { Phase06LessonContent } from "../types";

export const lesson35: Phase06LessonContent = {
  id: 35,
  title: "指数分布：设备还能运行多久才会发生故障？",
  english: "Exponential Distribution",
  question: "一台生产设备正在正常运行：接下来 1 小时内发生故障的概率是多少？至少还能运行 2 小时的概率是多少？平均要等多久才发生故障？",
  intro: {
    scenario:
      "车间里有一台关键的生产设备，平均每小时发生 0.5 次故障（也就是平均 2 小时发生一次）。设备现在运行正常，设备管理员需要回答三个问题：这台设备接下来 1 小时内会不会坏？至少还能连续运行 2 小时的把握有多大？平均要等多久才会发生下一次故障？他还听老师傅说：“设备坏不坏，和它已经开了多久没关系”，这是真的吗？",
    thinking: [
      "“距离下一次故障的等待时间”是一个连续型随机变量：可以是 0.3 小时、1.27 小时、5.0001 小时……",
      "故障可能随时发生，所以等待时间很短的情况最常见，等待时间越长越少见，密度曲线应该是递减的，而不是均匀的。",
      "如果每一刻发生故障的可能性都一样（恒定的故障率），“已经运行了 2 小时”会不会让接下来的故障概率发生变化？",
    ],
    reveal:
      "在平均发生率恒定为 $\\lambda$ 的条件下，等待下一次事件的时间 $X$ 服从指数分布：$f(x)=\\lambda e^{-\\lambda x}$（$x\\geq0$），$F(x)=1-e^{-\\lambda x}$，$E(X)=\\dfrac{1}{\\lambda}$，$D(X)=\\dfrac{1}{\\lambda^2}$，并且具有无记忆性：$P(X>s+t\\mid X>s)=P(X>t)$。",
  },
  problems: [
    "设备接下来 1 小时内发生故障的概率是多少？",
    "设备至少还能运行 2 小时的概率是多少？",
    "平均需要等待多长时间才会发生故障？等待时间的方差是多少？",
    "设备已经运行 2 小时没有故障，对接下来的故障概率有影响吗？",
  ],
  data: {
    tables: [
      {
        title: "表 1：$\\lambda=0.5$（每小时 0.5 次故障）时，等待时间 $X$ 的密度、分布函数与生存概率",
        headers: ["时间 $x$（小时）", "密度 $f(x)=0.5e^{-0.5x}$", "$F(x)=P(X\\leq x)$", "$P(X>x)=e^{-0.5x}$"],
        rows: [
          ["0", "0.5000", "0", "1"],
          ["0.5", "0.3894", "0.2212", "0.7788"],
          ["1", "0.3033", "0.3935", "0.6065"],
          ["2", "0.1839", "0.6321", "0.3679"],
          ["3", "0.1116", "0.7769", "0.2231"],
          ["4", "0.0677", "0.8647", "0.1353"],
          ["6", "0.0249", "0.9502", "0.0498"],
          ["8", "0.0092", "0.9817", "0.0183"],
        ],
        highlightRows: [2, 3],
        note: "$F(x)$ 逐渐上升并趋近 1，生存概率 $P(X>x)$ 逐渐下降并趋近 0；两者始终满足 $F(x)+P(X>x)=1$。设备 1 小时内发生故障的概率是 0.3935，至少运行 2 小时的概率是 0.3679。",
      },
      {
        title: "表 2：故障发生率 $\\lambda$ 对等待时间的影响",
        headers: ["$\\lambda$（次/小时）", "平均等待 $E(X)=\\dfrac1\\lambda$", "方差 $\\dfrac{1}{\\lambda^2}$", "$P(X\\leq1)$", "$P(X>2)$"],
        rows: [
          ["0.25", "4 小时", "16", "0.2212", "0.6065"],
          ["0.5", "2 小时", "4", "0.3935", "0.3679"],
          ["1", "1 小时", "1", "0.6321", "0.1353"],
        ],
        highlightRows: [1],
        note: "故障发生率越高，等待下一次故障的时间通常越短。",
      },
    ],
    analysis: [
      "密度曲线从 $f(0)=\\lambda$ 开始单调下降：等待时间很短的情况最常见，越长越少见，与均匀分布的水平线、钟形曲线都不同。",
      "平均等待时间 $\\dfrac{1}{\\lambda}=2$ 小时，但中位数只有 $\\dfrac{\\ln2}{\\lambda}\\approx1.39$ 小时：一半的设备在 1.39 小时内就会出故障，少数很耐用的设备把平均数“拉高”了。",
      "$P(X>x)=e^{-\\lambda x}$ 每增加 $\\dfrac{1}{\\lambda}\\cdot\\ln 2$ 小时就减半（半衰期），这是指数衰减的特征。",
    ],
    figure: "exponential-curve",
  },
  concepts: [
    {
      id: "k35-1",
      title: "定义随机变量与故障发生率",
      paragraphs: [
        "设 $X$ 表示“距离下一次故障发生的等待时间”，单位是小时。$X$ 是连续型随机变量，取值范围 $[0,+\\infty)$。",
        "设备平均每小时发生故障的速率为 $\\lambda=0.5$（次/小时）。",
      ],
    },
    {
      id: "k35-2",
      title: "指数分布的概率密度函数",
      paragraphs: ["如果事件以恒定的平均速率 $\\lambda$ 随机发生，等待时间 $X$ 服从参数为 $\\lambda$ 的指数分布，记作 $X\\sim\\text{Exp}(\\lambda)$，密度函数为：", "$f(x)=\\lambda e^{-\\lambda x},\\quad x\\geq0$"],
      terms: [
        { term: "$\\lambda$", meaning: "单位时间内的平均事件发生率（次/小时）。$\\lambda>0$。" },
        { term: "$x$", meaning: "等待时间（小时），$x\\geq0$。" },
        { term: "$e$", meaning: "自然常数，$e\\approx2.71828$。" },
      ],
      tip: { kind: "hint", text: "指数分布描述恒定发生率下的等待时间。$x<0$ 时 $f(x)=0$，等待时间不可能为负。" },
    },
    {
      id: "k35-3",
      title: "分布函数与生存函数",
      paragraphs: [
        "分布函数：$F(x)=P(X\\leq x)=1-e^{-\\lambda x}$，表示等待时间不超过 $x$ 的概率。",
        "生存函数：$P(X>x)=e^{-\\lambda x}$，表示等待时间超过 $x$ 的概率（设备至少还能运行 $x$ 小时）。",
      ],
      terms: [
        { term: "$F(x)$", meaning: "等待时间不超过 $x$ 的概率（$x$ 小时内发生故障）。" },
        { term: "$P(X>x)$", meaning: "等待时间超过 $x$ 的概率（$x$ 小时内没有故障）。" },
      ],
    },
    {
      id: "k35-4",
      title: "期望与方差",
      paragraphs: ["平均等待时间：$E(X)=\\dfrac{1}{\\lambda}$。", "方差：$D(X)=\\dfrac{1}{\\lambda^2}$。", "$\\lambda=0.5$ 时，$E(X)=2$ 小时，$D(X)=4$，标准差 $\\sigma=2$ 小时。"],
    },
    {
      id: "k35-5",
      title: "无记忆性",
      paragraphs: [
        "指数分布具有无记忆性：",
        "$P(X>s+t\\mid X>s)=P(X>t)$",
        "含义：已经等待（运行）了 $s$ 小时，还要再等 $t$ 小时以上的概率，与“重新开始观察时等 $t$ 小时以上”的概率相同。",
      ],
      tip: { kind: "warn", text: "无记忆性只在“恒定故障率”的理想模型下成立。真实设备会老化磨损（运行越久越容易坏），也可能有早期缺陷，这时不能直接使用指数分布。" },
    },
  ],
  basics: [
    {
      id: "b35-1",
      title: "为什么说指数分布描述“恒定发生率下的等待时间”？",
      paragraphs: [
        "假设每一小段很短的时间 $\\Delta t$ 里，设备发生故障的概率约为 $\\lambda\\,\\Delta t$，而且不论设备已经运行了多久，这个概率都不变。这就是“恒定发生率”。",
        "要等到时间 $x$ 之后才发生故障，就要在 $[0,x]$ 内一次故障都没有。把 $[0,x]$ 切成很多小段，每段都“没有故障”，概率连乘的极限就是 $e^{-\\lambda x}$。",
      ],
    },
    {
      id: "b35-2",
      title: "和第 29 课泊松分布是什么关系？",
      paragraphs: [
        "泊松分布数的是“一段固定时间内发生了多少次故障”（离散型）；指数分布量的是“距离下一次故障要等多久”（连续型）。两者描述的是同一个恒定发生率的随机过程。",
        "对 $[0,x]$ 内的故障次数 $N$：平均次数 $\\lambda x$，$P(N=0)=e^{-\\lambda x}$。而“$N=0$”恰好等价于“下一次故障在 $x$ 之后”，所以 $P(X>x)=e^{-\\lambda x}$。",
      ],
    },
    {
      id: "b35-3",
      title: "为什么平均等待时间是 $\\dfrac{1}{\\lambda}$？",
      paragraphs: [
        "平均每小时发生 0.5 次，就是平均每 $\\dfrac{1}{0.5}=2$ 小时发生一次。发生率越高，平均等待越短。",
        "$E(X)=\\dfrac{1}{\\lambda}$ 与 $\\lambda$ 成反比：$\\lambda=0.25$ 时 4 小时，$\\lambda=1$ 时只需 1 小时。",
      ],
    },
    {
      id: "b35-4",
      title: "无记忆性的直观理解",
      paragraphs: [
        "一台设备已经连续运行了 2 小时，没有故障。你可能觉得它“该坏了”，也可能觉得它“已经很可靠”。在恒定故障率的指数模型下，这两种感觉都不对：设备没有“疲劳”，也没有“越来越耐用”。",
        "所以它再运行 1 小时没有故障的概率，与一台全新设备运行 1 小时没有故障的概率相同，都是 $e^{-0.5}\\approx0.6065$。",
      ],
    },
    {
      id: "b35-5",
      title: "理想化模型的局限",
      paragraphs: [
        "真实设备的故障率往往不恒定：新设备可能有“早期故障”（前期故障率高），长期使用后又会老化磨损（后期故障率升高）。这些设备不满足无记忆性。",
        "指数分布更适合：没有明显磨损、故障主要由随机冲击引起的设备或电子元件，以及到达间隔（如两次来电之间的时间）。",
      ],
    },
  ],
  comparison: {
    title: "对比：泊松分布（第 29 课）与指数分布（本课）",
    headers: ["对比项目", "泊松分布", "指数分布"],
    rows: [
      ["随机变量", "固定时间内发生的次数 $N$", "距离下一次事件的等待时间 $X$"],
      ["类型", "离散型（0, 1, 2, …）", "连续型（$x\\geq0$）"],
      ["参数", "平均次数 $\\lambda t$", "发生率 $\\lambda$"],
      ["典型问题", "1 小时内发生 0 次、2 次故障的概率", "下一次故障前要等多久"],
      ["联系", "$P(N=0)=e^{-\\lambda x}$", "$P(X>x)=e^{-\\lambda x}$（相同）"],
    ],
  },
  derivations: [
    {
      title: "分布函数与生存函数的推导",
      intro: "$f(x)=\\lambda e^{-\\lambda x}$（$x\\geq0$）。",
      steps: [
        { text: "按定义，$F(x)=P(X\\leq x)$ 是密度从 0 到 $x$ 的面积：", tex: ["F(x)=\\int_0^x\\lambda e^{-\\lambda t}\\,dt"] },
        { text: "$\\lambda e^{-\\lambda t}$ 的原函数是 $-e^{-\\lambda t}$：", tex: ["=\\left[-e^{-\\lambda t}\\right]_0^x=-e^{-\\lambda x}-(-e^{0})=1-e^{-\\lambda x}"] },
        { text: "等待时间超过 $x$ 是对立事件：", tex: ["P(X>x)=1-F(x)=e^{-\\lambda x}"] },
        { text: "总面积检验：$x\\to+\\infty$ 时 $e^{-\\lambda x}\\to0$，所以 $F(+\\infty)=1$，满足总面积为 1。" },
      ],
      conclusion: "$F(x)=1-e^{-\\lambda x}$，$P(X>x)=e^{-\\lambda x}$。",
    },
    {
      title: "用 λ=0.5 计算（完整过程）",
      steps: [
        { text: "平均等待时间与方差：", tex: ["E(X)=\\dfrac{1}{\\lambda}=\\dfrac{1}{0.5}=2\\text{ 小时},\\qquad D(X)=\\dfrac{1}{\\lambda^2}=\\dfrac{1}{0.25}=4"] },
        { text: "1 小时内发生故障的概率（$x=1$）：", tex: ["P(X\\leq1)=1-e^{-0.5\\times1}=1-e^{-0.5}\\approx1-0.6065=0.3935"] },
        { text: "至少再运行 2 小时的概率（$x=2$）：", tex: ["P(X>2)=e^{-0.5\\times2}=e^{-1}\\approx0.3679"] },
        { text: "标准差：", tex: ["\\sigma=\\sqrt{D(X)}=\\sqrt{4}=2\\text{ 小时}"] },
      ],
      conclusion: "1 小时内发生故障的概率约 39.35%；至少还能运行 2 小时的概率约 36.79%；平均等待 2 小时。",
    },
    {
      title: "期望与方差的推导",
      steps: [
        { text: "期望 $E(X)=\\int_0^{\\infty}x\\,\\lambda e^{-\\lambda x}\\,dx$。用分部积分（$u=x$，$dv=\\lambda e^{-\\lambda x}dx$）：", tex: ["E(X)=\\left[-xe^{-\\lambda x}\\right]_0^{\\infty}+\\int_0^{\\infty}e^{-\\lambda x}\\,dx=0+\\dfrac{1}{\\lambda}=\\dfrac{1}{\\lambda}"] },
        { text: "再算 $E(X^2)$，同样分部积分一次：", tex: ["E(X^2)=\\int_0^{\\infty}x^2\\lambda e^{-\\lambda x}dx=\\left[-x^2e^{-\\lambda x}\\right]_0^{\\infty}+2\\int_0^{\\infty}xe^{-\\lambda x}dx=\\dfrac{2}{\\lambda}\\cdot E(X)=\\dfrac{2}{\\lambda^2}"] },
        { text: "方差：", tex: ["D(X)=E(X^2)-[E(X)]^2=\\dfrac{2}{\\lambda^2}-\\dfrac{1}{\\lambda^2}=\\dfrac{1}{\\lambda^2}"] },
      ],
      conclusion: "$E(X)=\\dfrac{1}{\\lambda}$，$D(X)=\\dfrac{1}{\\lambda^2}$。",
    },
    {
      title: "无记忆性的证明",
      intro: "已知设备已经运行了 $s$ 小时没有故障（事件 $X>s$），求它再运行 $t$ 小时以上的概率。",
      steps: [
        { text: "条件概率的定义。因为 $X>s+t$ 包含于 $X>s$，所以分子是 $P(X>s+t)$：", tex: ["P(X>s+t\\mid X>s)=\\dfrac{P(X>s+t)}{P(X>s)}"] },
        { text: "代入生存函数 $e^{-\\lambda x}$：", tex: ["=\\dfrac{e^{-\\lambda(s+t)}}{e^{-\\lambda s}}=e^{-\\lambda t}"] },
        { text: "而 $e^{-\\lambda t}=P(X>t)$，所以：", tex: ["P(X>s+t\\mid X>s)=P(X>t)"] },
        { text: "代入 $\\lambda=0.5$，$s=2$，$t=1$：", tex: ["P(X>3\\mid X>2)=\\dfrac{e^{-1.5}}{e^{-1}}=e^{-0.5}\\approx0.6065=P(X>1)"] },
      ],
      conclusion: "运行了 2 小时的设备，再运行 1 小时没有故障的概率与全新设备相同，都是 0.6065。这只在恒定故障率的理想化模型中成立。",
    },
  ],
  formulas: [
    {
      title: "指数分布的概率密度函数",
      latex: "f(x)=\\lambda e^{-\\lambda x},\\quad x\\geq0",
      symbols: [
        { symbol: "\\lambda", meaning: "单位时间内的平均事件发生率" },
        { symbol: "x", meaning: "等待时间" },
        { symbol: "e", meaning: "自然常数" },
      ],
      substitution: ["\\lambda=0.5", "f(x)=0.5e^{-0.5x}", "f(0)=0.5"],
      explanation: "曲线从 $\\lambda$ 开始单调下降。",
    },
    {
      title: "分布函数与生存函数",
      latex: "F(x)=P(X\\leq x)=1-e^{-\\lambda x},\\qquad P(X>x)=e^{-\\lambda x}",
      symbols: [
        { symbol: "F(x)", meaning: "等待时间不超过 $x$ 的概率" },
        { symbol: "P(X>x)", meaning: "等待时间超过 $x$ 的概率" },
      ],
      substitution: ["P(X\\leq1)=1-e^{-0.5}\\approx0.3935", "P(X>2)=e^{-1}\\approx0.3679"],
      explanation: "$F(x)+P(X>x)=1$。",
    },
    {
      title: "数学期望与方差",
      latex: "E(X)=\\dfrac{1}{\\lambda},\\qquad D(X)=\\dfrac{1}{\\lambda^2}",
      symbols: [
        { symbol: "E(X)", meaning: "平均等待时间" },
        { symbol: "D(X)", meaning: "等待时间的方差" },
      ],
      substitution: ["E(X)=\\dfrac{1}{0.5}=2", "D(X)=\\dfrac{1}{0.5^2}=4"],
      explanation: "$\\lambda$ 越大，平均等待越短，波动也越小。",
    },
    {
      title: "无记忆性",
      latex: "P(X>s+t\\mid X>s)=P(X>t)",
      symbols: [
        { symbol: "s", meaning: "已经运行的时间" },
        { symbol: "t", meaning: "接下来再运行的时间" },
      ],
      substitution: ["s=2,\\ t=1", "P(X>3\\mid X>2)=P(X>1)=e^{-0.5}\\approx0.6065"],
      explanation: "仅在恒定故障率的理想化模型下成立。",
    },
  ],
  figures: [
    {
      id: "memoryless",
      title: "无记忆性：已经运行 s 小时之后，剩下的曲线形状没有变",
      caption: "拖动 $s$：橙色是“已经运行 $s$ 小时”之后剩下的部分；把它放大到总面积为 1，它的形状与整条指数曲线完全一样。",
    },
  ],
  interactives: [
    {
      id: "exponentialLab",
      title: "互动实验：设备故障等待时间模拟器",
      description:
        "调节故障发生率 λ（预设 0.25、0.5、1，也可以自定义）和观察时间 x。左图是指数概率密度曲线，橙色阴影是“等待时间超过 x”的概率；右图是累积分布函数 F(x)。页面实时显示 f(x)、F(x)、生存概率、平均等待时间与方差，并用 20000 台设备的随机模拟验证无记忆性。",
    },
  ],
  cases: [
    {
      title: "生产设备的故障",
      field: "设备维护",
      scenario: "设备平均每小时故障 0.5 次，$X\\sim\\text{Exp}(0.5)$。",
      steps: [
        "1 小时内发生故障：$P(X\\leq1)=1-e^{-0.5}\\approx0.3935$。",
        "至少运行 2 小时：$P(X>2)=e^{-1}\\approx0.3679$。",
        "平均等待 2 小时，据此制定巡检周期。",
      ],
      result: "给设备管理员提供可量化的故障风险。",
    },
    {
      title: "客服中心两个来电之间的时间",
      field: "客服运营",
      scenario: "平均每分钟 0.5 个来电，下一个来电的等待时间 $X\\sim\\text{Exp}(0.5)$（分钟）。",
      steps: [
        "$P(X\\leq1)=1-e^{-0.5}\\approx0.3935$，即 1 分钟内会来电的概率。",
        "$E(X)=2$ 分钟。",
        "局限：高峰期来电率变化，需要分时段估计 $\\lambda$。",
      ],
      result: "同一个模型既描述来电的次数（泊松），也描述来电的间隔（指数）。",
    },
    {
      title: "电子元件的寿命",
      field: "质量可靠性",
      scenario: "某电子元件平均寿命 1000 小时，即 $\\lambda=\\dfrac{1}{1000}=0.001$。",
      steps: [
        "$P(X>500)=e^{-0.001\\times500}=e^{-0.5}\\approx0.6065$。",
        "已工作 500 小时的元件再工作 500 小时：$P(X>1000\\mid X>500)=e^{-0.5}\\approx0.6065$（无记忆性）。",
        "局限：元件长期使用后会老化，指数模型只适用于故障率稳定的阶段。",
      ],
      result: "用指数模型估计电子元件“偶发故障期”的可靠性。",
    },
    {
      title: "网站两次请求之间的间隔",
      field: "互联网运营",
      scenario: "平均每秒 2 个请求，两次请求之间的间隔 $X\\sim\\text{Exp}(2)$（秒）。",
      steps: [
        "$P(X\\leq0.5)=1-e^{-1}\\approx0.6321$。",
        "平均间隔 $\\dfrac{1}{2}=0.5$ 秒。",
        "局限：用户集中访问时请求成批到来，指数模型会低估短间隔的概率。",
      ],
      result: "指数分布是排队论、流量建模的基础。",
    },
  ],
  exercises: [
    {
      id: "e35-1",
      level: "basic",
      question: "设备故障等待时间 $X\\sim\\text{Exp}(\\lambda)$，$\\lambda=0.5$（次/小时），平均等待时间 $E(X)$ 是多少？",
      options: [
        { text: "2 小时", note: "$E(X)=\\dfrac{1}{\\lambda}=\\dfrac{1}{0.5}=2$，正确。" },
        { text: "0.5 小时", note: "0.5 是故障发生率 $\\lambda$，平均等待时间是它的倒数。" },
        { text: "4 小时", note: "4 是方差 $\\dfrac{1}{\\lambda^2}$，不是平均值。" },
      ],
      correctIndex: 0,
      explanation: "$E(X)=\\dfrac{1}{\\lambda}=2$ 小时；$D(X)=\\dfrac{1}{\\lambda^2}=4$。",
      verify: { expected: 2, display: "2 小时" },
    },
    {
      id: "e35-2",
      level: "basic",
      question: "$\\lambda=0.5$ 时，设备至少还能运行 2 小时的概率 $P(X>2)$ 约为多少？",
      options: [
        { text: "0.3679", note: "$P(X>2)=e^{-0.5\\times2}=e^{-1}\\approx0.3679$，正确。" },
        { text: "0.6321", note: "这是 2 小时内发生故障的概率 $F(2)=1-e^{-1}$。" },
        { text: "0.5", note: "没有依据，“平均每小时 0.5 次”不是概率 0.5。" },
      ],
      correctIndex: 0,
      explanation: "生存函数 $P(X>x)=e^{-\\lambda x}$，代入 $x=2$：$e^{-1}\\approx0.3679$。",
      verify: { expected: 0.36787944, display: "0.3679" },
    },
    {
      id: "e35-3",
      level: "application",
      question: "$\\lambda=0.5$ 时，设备 1 小时内发生故障的概率 $P(X\\leq1)$ 约为多少？",
      options: [
        { text: "0.3935", note: "$F(1)=1-e^{-0.5}\\approx0.3935$，正确。" },
        { text: "0.6065", note: "这是 1 小时内没有故障的概率 $e^{-0.5}$。" },
        { text: "0.5", note: "没有依据，不要把发生率直接当作概率。" },
      ],
      correctIndex: 0,
      explanation: "$P(X\\leq1)=1-e^{-\\lambda\\times1}=1-e^{-0.5}\\approx1-0.6065=0.3935$。",
      verify: { expected: 0.39346934, display: "0.3935" },
    },
    {
      id: "e35-4",
      level: "application",
      question: "设备（指数模型，$\\lambda=0.5$）已经连续运行了 2 小时没有故障，它再运行 1 小时以上不出故障的概率是多少？",
      options: [
        { text: "0.6065，和全新设备运行 1 小时没有故障的概率相同", note: "无记忆性：$P(X>3\\mid X>2)=P(X>1)=e^{-0.5}\\approx0.6065$，正确。" },
        { text: "0.3679，因为已经运行了 2 小时", note: "$e^{-1}$ 是“从头开始运行 2 小时没有故障”的概率，不是条件概率。" },
        { text: "比 0.6065 小得多，因为设备已经很旧了", note: "在恒定故障率的指数模型中，设备不会因为运行时间长而“变旧”。" },
      ],
      correctIndex: 0,
      explanation: "$P(X>3\\mid X>2)=\\dfrac{e^{-1.5}}{e^{-1}}=e^{-0.5}\\approx0.6065$。",
      verify: { expected: 0.60653066, display: "0.6065，和全新设备" },
    },
    {
      id: "e35-5",
      level: "comprehensive",
      question: "关于指数分布的无记忆性，下面哪个说法是正确的？",
      options: [
        { text: "它只在“故障发生率恒定”的理想化模型下成立，会老化磨损的设备不适用", note: "正确：真实设备的故障率可能随时间变化，需要换用其他模型。" },
        { text: "所有设备都具有无记忆性，所以运行多久都不用维护", note: "无记忆性是模型假设，并不是所有设备的真实性质。" },
        { text: "无记忆性表示设备永远不会发生故障", note: "无记忆性只说明“已运行时间不影响接下来的故障概率”，并不表示不会故障。" },
      ],
      correctIndex: 0,
      explanation: "指数分布是恒定故障率下的理想化模型；设备若会老化（故障率上升）或有早期缺陷（故障率下降），就不能使用指数分布。",
      verify: { expected: 1, display: "故障发生率恒定" },
    },
  ],
  summary: {
    concepts: [
      "指数分布 $\\text{Exp}(\\lambda)$ 描述恒定发生率 $\\lambda$ 下，距离下一次事件的等待时间。",
      "$f(x)=\\lambda e^{-\\lambda x}$；$F(x)=1-e^{-\\lambda x}$；$P(X>x)=e^{-\\lambda x}$；$E(X)=\\dfrac{1}{\\lambda}$；$D(X)=\\dfrac{1}{\\lambda^2}$。",
      "$\\lambda=0.5$ 时：平均等待 2 小时；1 小时内故障的概率 0.3935；至少运行 2 小时的概率 0.3679。",
      "无记忆性：$P(X>s+t\\mid X>s)=P(X>t)$，只在恒定故障率的理想模型下成立。",
    ],
    formulas: [
      "f(x)=\\lambda e^{-\\lambda x},\\ x\\geq0",
      "F(x)=1-e^{-\\lambda x}",
      "P(X>x)=e^{-\\lambda x}",
      "E(X)=\\dfrac{1}{\\lambda},\\ D(X)=\\dfrac{1}{\\lambda^2}",
      "P(X>s+t\\mid X>s)=P(X>t)",
    ],
    conditions: ["事件以恒定的平均速率随机发生。", "等待时间的单位与 $\\lambda$ 的时间单位一致。"],
    pitfalls: [
      "把发生率 $\\lambda$ 与平均等待时间 $\\dfrac{1}{\\lambda}$ 混淆。",
      "时间单位不一致（$\\lambda$ 是每小时，$x$ 却用分钟）。",
      "对会老化磨损的设备直接套用无记忆性。",
    ],
  },
  next: {
    title: "第 36 课：正态分布",
    reason: "均匀分布的密度是水平线，指数分布的密度单调递减。但产品重量、身高、测量误差这些量，大多“中间多、两头少”，密度曲线像一座钟。这就是自然界最常见的正态分布。",
    questions: [
      "为什么大量随机因素叠加的结果，常常呈现钟形曲线？",
      "钟形曲线的位置和宽窄由哪两个参数决定？",
      "第 36—40 课：正态分布、密度曲线、标准正态分布、标准化与 Z 分数、实际应用。",
    ],
  },
};
