import type { Phase05LessonContent } from "../types";

export const lesson29: Phase05LessonContent = {
  id: 29,
  title: "泊松分布：一小时内收到多少个维修请求？",
  english: "Poisson Distribution",
  question: "数字电视维护部门平均每小时收到 4 个维修请求。一小时内没有请求、恰好 2 个、4 个、8 个请求的概率各是多少？",
  intro: {
    scenario:
      "一家数字电视维护部门每天都会收到维修请求。值班经理统计后发现，平均每小时会收到 4 个维修请求，但每个小时实际收到的数量并不一样：有时 1 个，有时 7 个，偶尔还有整整一小时无人来电。经理需要决定每个班次安排几名维修员，才不会既浪费人力、又不耽误用户。",
    thinking: [
      "这里没有“检测了多少件产品”，请求随时都可能到来。二项分布需要的“试验次数 $n$”在哪里？",
      "我们只知道“平均每小时 4 个”，能不能只靠这一个数字，算出一小时内收到 0 个、2 个、8 个请求的概率？",
      "如果把统计时间改成 30 分钟或 8 小时，平均数应该怎样变化？",
    ],
    reveal:
      "对于“固定时间区间内随机发生的事件次数”，只要知道平均发生次数 $\\lambda$，就能用泊松分布算出每个次数的概率。泊松分布只有一个参数 $\\lambda$，它既是平均次数，也是方差。",
  },
  problems: [
    "一小时内没有维修请求的概率是多少？",
    "一小时内收到 2 个请求的概率是多少？",
    "一小时内收到 4 个请求的概率是多少？",
    "一小时内收到 8 个请求的概率是多少？",
  ],
  data: {
    tables: [
      {
        title: "表 1：平均每小时 4 个请求（$\\lambda=4$）时，一小时内请求数 $X$ 的概率（按公式计算）",
        headers: ["请求数 $k$", "$P(X=k)$", "累计 $P(X\\leq k)$"],
        rows: [
          ["0", "0.0183", "0.0183"],
          ["1", "0.0733", "0.0916"],
          ["2", "0.1465", "0.2381"],
          ["3", "0.1954", "0.4335"],
          ["4", "0.1954", "0.6288"],
          ["5", "0.1563", "0.7851"],
          ["6", "0.1042", "0.8893"],
          ["7", "0.0595", "0.9489"],
          ["8", "0.0298", "0.9786"],
          ["9", "0.0132", "0.9919"],
          ["10", "0.0053", "0.9972"],
          ["11 及以上", "0.0028", "1"],
        ],
        highlightRows: [0, 2, 4, 8],
        note: "平均 4 个请求，但最可能的是 3 个或 4 个（概率相同）；一小时没有请求的概率约 1.8%。",
      },
      {
        title: "表 2：同样的请求强度，不同时间区间对应的平均次数 $\\lambda$",
        headers: ["时间区间", "区间长度", "平均请求数 $\\lambda$", "无请求的概率 $e^{-\\lambda}$"],
        rows: [
          ["15 分钟", "0.25 小时", "$4\\times0.25=1$", "0.3679"],
          ["30 分钟", "0.5 小时", "$4\\times0.5=2$", "0.1353"],
          ["1 小时", "1 小时", "$4\\times1=4$", "0.0183"],
          ["8 小时", "8 小时", "$4\\times8=32$", "约 $1.3\\times10^{-14}$（几乎为 0）"],
        ],
        note: "区间变长，平均次数按比例增大；泊松分布中的 $\\lambda$ 永远是“所统计区间内”的平均次数。",
      },
    ],
    analysis: [
      "平均 4 个请求，实际每小时在 2 到 6 个之间的概率很大：$P(2\\leq X\\leq6)=0.1465+0.1954+0.1954+0.1563+0.1042\\approx0.7978$，约 80%。",
      "出现 8 个请求的概率约 3%，出现 10 个及以上约 0.8%：极端繁忙的小时少见，但并非不可能。",
      "$k=3$ 和 $k=4$ 的概率相同（都是 0.1954）：当 $\\lambda$ 是整数时，$\\lambda-1$ 和 $\\lambda$ 同为最可能的取值。",
    ],
    figure: "poisson-shapes",
  },
  concepts: [
    {
      id: "k29-1",
      title: "定义随机变量与参数 λ",
      paragraphs: [
        "设 $X$ 表示一小时内收到的维修请求数量。$X$ 的取值是 $0,1,2,\\ldots$，没有上限。",
        "设 $\\lambda$ 表示这个时间区间内事件发生的平均次数。本课 $\\lambda=4$（每小时 4 个）。",
      ],
    },
    {
      id: "k29-2",
      title: "泊松模型的基本条件",
      paragraphs: ["把维修请求看成泊松过程，需要满足下面的假设："],
      terms: [
        { term: "固定区间", meaning: "统计的是固定长度的时间（或固定面积、长度的空间）内的事件次数。" },
        { term: "平均发生率稳定", meaning: "在整个考察期内，单位时间的平均请求数基本不变。" },
        { term: "事件相互独立", meaning: "一个请求的出现不影响其他请求是否出现，不成批、不连锁。" },
        { term: "不会同时发生多个", meaning: "足够短的时间内，最多发生 1 个事件。" },
      ],
      tip: { kind: "warn", text: "不能把所有计数数据都直接当成泊松分布。若上班高峰与凌晨的请求率相差很大，或一次故障会引发一连串请求，就违反了泊松假设。" },
    },
    {
      id: "k29-3",
      title: "泊松分布的记号",
      paragraphs: ["满足上述条件时，$X$ 服从参数为 $\\lambda$ 的泊松分布，记作：", "$X\\sim\\text{Poisson}(\\lambda)$", "本课 $X\\sim\\text{Poisson}(4)$。"],
      terms: [
        { term: "$\\lambda$", meaning: "单位时间（区间）内平均发生次数。" },
        { term: "$k$", meaning: "实际发生次数，$k=0,1,2,\\ldots$" },
        { term: "$e$", meaning: "自然常数，$e\\approx2.71828$。" },
        { term: "$k!$", meaning: "$k$ 的阶乘：$k!=k\\times(k-1)\\times\\cdots\\times1$，规定 $0!=1$。" },
      ],
    },
  ],
  basics: [
    {
      id: "b29-1",
      title: "泊松分布从哪里来？（把一小时切成很多小段）",
      paragraphs: [
        "把 1 小时均分成 $n$ 个很短的小段，每个小段里要么来 1 个请求、要么没有。每段来 1 个请求的概率约为 $\\dfrac{\\lambda}{n}$（这样平均一小时就是 $n\\times\\dfrac{\\lambda}{n}=\\lambda$ 个）。",
        "各小段独立，所以一小时内的请求数近似服从 $B\\left(n,\\dfrac{\\lambda}{n}\\right)$。让 $n$ 越来越大，二项分布的极限就是泊松分布。",
      ],
    },
    {
      id: "b29-2",
      title: "公式里的 $e^{-\\lambda}$ 有什么用？",
      paragraphs: [
        "$\\dfrac{\\lambda^k}{k!}$ 描述不同次数的相对大小；这些数加起来是 $\\sum_{k=0}^{\\infty}\\dfrac{\\lambda^k}{k!}=e^{\\lambda}$。",
        "乘上 $e^{-\\lambda}$ 之后，所有概率之和恰好等于 $e^{-\\lambda}\\cdot e^{\\lambda}=1$，所以它是合法的概率分布。",
      ],
    },
    {
      id: "b29-3",
      title: "为什么期望和方差相等？",
      paragraphs: [
        "二项分布的期望是 $np$，方差是 $np(1-p)$。泊松分布是 $n$ 很大、$p=\\dfrac{\\lambda}{n}$ 很小时的极限：$np=\\lambda$，而 $1-p\\to1$。",
        "于是 $np(1-p)\\to\\lambda\\times1=\\lambda$：方差与期望相等。",
      ],
      tip: { kind: "hint", text: "检验泊松模型是否合适的小方法：用真实数据算平均数和方差，如果方差明显大于平均数，说明请求“扎堆”到来，泊松模型会低估波动。" },
    },
    {
      id: "b29-4",
      title: "泊松分布的局限",
      paragraphs: [
        "平均发生率不稳定（白天夜晚差别大）、事件会成批发生（一次停电引发大量报修）、或者计数有明确上限（100 件产品里的不合格数不可能超过 100），都不适合直接使用泊松分布。",
        "遇到这些情况，可以缩小统计区间（分时段分别建模），或者换用其他模型。",
      ],
    },
  ],
  comparison: {
    title: "对比：二项分布与泊松分布",
    headers: ["对比项目", "二项分布", "泊松分布"],
    rows: [
      ["有没有固定的试验次数", "有，$n$ 次", "没有，只有固定的时间（空间）区间"],
      ["参数", "$n,\\ p$", "$\\lambda$"],
      ["取值范围", "$0,1,\\ldots,n$", "$0,1,2,\\ldots$（无上限）"],
      ["期望", "$np$", "$\\lambda$"],
      ["方差", "$np(1-p)$", "$\\lambda$"],
      ["联系", "$n$ 很大、$p$ 很小时，$B(n,p)\\approx\\text{Poisson}(np)$", "$\\lambda=np$"],
    ],
  },
  derivations: [
    {
      title: "用 λ=4 计算（完整过程）",
      intro: "公式：$P(X=k)=\\dfrac{e^{-\\lambda}\\lambda^k}{k!}$，代入 $\\lambda=4$，$e^{-4}\\approx0.018316$。",
      steps: [
        { text: "一小时内没有请求（$k=0$，$4^0=1$，$0!=1$）：", tex: ["P(X=0)=\\dfrac{e^{-4}\\,4^{0}}{0!}=\\dfrac{e^{-4}\\times1}{1}=e^{-4}\\approx0.0183"] },
        { text: "恰好 2 个请求（$4^2=16$，$2!=2$）：", tex: ["P(X=2)=\\dfrac{e^{-4}\\,4^{2}}{2!}=\\dfrac{16}{2}\\,e^{-4}=8e^{-4}\\approx0.1465"] },
        { text: "恰好 4 个请求（$4^4=256$，$4!=24$）：", tex: ["P(X=4)=\\dfrac{e^{-4}\\,4^{4}}{4!}=\\dfrac{256}{24}\\,e^{-4}\\approx10.667\\times0.018316\\approx0.1954"] },
        { text: "恰好 8 个请求（$4^8=65536$，$8!=40320$）：", tex: ["P(X=8)=\\dfrac{e^{-4}\\,4^{8}}{8!}=\\dfrac{65536}{40320}\\,e^{-4}\\approx1.6254\\times0.018316\\approx0.0298"] },
      ],
      conclusion: "没有请求 1.83%，2 个请求 14.65%，4 个请求 19.54%，8 个请求 2.98%。平均是 4 个，所以 4 个的概率最大，8 个已经比较少见。",
    },
    {
      title: "泊松公式的来源：二项分布的极限",
      intro: "把一小时分成 $n$ 段，每段来请求的概率为 $\\dfrac{\\lambda}{n}$，则请求数近似服从 $B\\left(n,\\dfrac{\\lambda}{n}\\right)$。",
      steps: [
        { text: "写出二项概率并拆开组合数：", tex: ["P(X=k)=C_n^k\\left(\\dfrac{\\lambda}{n}\\right)^{k}\\left(1-\\dfrac{\\lambda}{n}\\right)^{n-k}=\\dfrac{\\lambda^k}{k!}\\cdot\\dfrac{n(n-1)\\cdots(n-k+1)}{n^k}\\cdot\\left(1-\\dfrac{\\lambda}{n}\\right)^{n}\\left(1-\\dfrac{\\lambda}{n}\\right)^{-k}"] },
        { text: "令 $n\\to\\infty$：中间的分式趋于 1，$\\left(1-\\dfrac{\\lambda}{n}\\right)^{-k}$ 趋于 1，而 $\\left(1-\\dfrac{\\lambda}{n}\\right)^{n}$ 趋于 $e^{-\\lambda}$：", tex: ["P(X=k)\\to\\dfrac{\\lambda^k}{k!}\\cdot1\\cdot e^{-\\lambda}\\cdot1=\\dfrac{e^{-\\lambda}\\lambda^{k}}{k!}"] },
      ],
      conclusion: "这就是泊松分布的概率公式。它是“很多次、每次概率很小”的独立试验的极限。",
    },
    {
      title: "数学期望与方差",
      steps: [
        { text: "期望：$k=0$ 的项为 0；把 $k$ 与 $k!$ 约分，再提出 $\\lambda$：", tex: ["E(X)=\\sum_{k=0}^{\\infty}k\\,\\dfrac{e^{-\\lambda}\\lambda^k}{k!}=\\lambda e^{-\\lambda}\\sum_{k=1}^{\\infty}\\dfrac{\\lambda^{k-1}}{(k-1)!}=\\lambda e^{-\\lambda}e^{\\lambda}=\\lambda"] },
        { text: "用同样的方法可得 $E[X(X-1)]=\\lambda^2$，再用 $D(X)=E[X(X-1)]+E(X)-[E(X)]^2$：", tex: ["D(X)=\\lambda^2+\\lambda-\\lambda^2=\\lambda"] },
        { text: "代入 $\\lambda=4$：", tex: ["E(X)=4,\\qquad D(X)=4,\\qquad\\sigma=\\sqrt{4}=2"] },
      ],
      conclusion: "平均每小时 4 个请求，波动的标准差是 2 个，所以“4 ± 2”即 2 到 6 个请求是最常见的范围。",
    },
    {
      title: "时间区间不同时如何调整 λ",
      steps: [
        { text: "泊松分布的 $\\lambda$ 是“所统计区间内”的平均次数，所以：", tex: ["\\lambda_{\\text{区间}}=\\lambda_{\\text{每小时}}\\times\\text{区间长度（小时）}"] },
        { text: "15 分钟（0.25 小时）：", tex: ["\\lambda=4\\times0.25=1,\\qquad P(X=0)=e^{-1}\\approx0.3679"] },
        { text: "30 分钟（0.5 小时）：", tex: ["\\lambda=4\\times0.5=2,\\qquad P(X=0)=e^{-2}\\approx0.1353"] },
        { text: "8 小时：", tex: ["\\lambda=4\\times8=32"] },
      ],
      conclusion: "区间越短，平均次数越小，“没有请求”越常见；千万不要在 30 分钟的问题里仍然使用 $\\lambda=4$。",
    },
  ],
  formulas: [
    {
      title: "泊松分布的概率公式",
      latex: "P(X=k)=\\dfrac{e^{-\\lambda}\\lambda^{k}}{k!},\\qquad k=0,1,2,\\ldots",
      symbols: [
        { symbol: "\\lambda", meaning: "单位时间（区间）内平均发生次数" },
        { symbol: "k", meaning: "实际发生次数" },
        { symbol: "e", meaning: "自然常数 2.71828…" },
        { symbol: "k!", meaning: "k 的阶乘" },
      ],
      substitution: [
        "\\lambda=4",
        "P(X=0)=\\dfrac{e^{-4}4^0}{0!}=e^{-4}\\approx0.0183",
        "P(X=2)=\\dfrac{e^{-4}4^2}{2!}\\approx0.1465",
        "P(X=4)=\\dfrac{e^{-4}4^4}{4!}\\approx0.1954",
      ],
      explanation: "只需要知道平均次数 λ，就可以算出每个次数的概率。",
    },
    {
      title: "数学期望",
      latex: "E(X)=\\lambda",
      symbols: [{ symbol: "E(X)", meaning: "平均次数" }],
      substitution: ["E(X)=4"],
      explanation: "参数 λ 就是平均次数。",
    },
    {
      title: "方差",
      latex: "D(X)=\\lambda",
      symbols: [{ symbol: "D(X)", meaning: "次数的方差" }],
      substitution: ["D(X)=4,\\ \\sigma=2"],
      explanation: "泊松分布的方差等于期望。",
    },
  ],
  figures: [
    {
      id: "poisson-shapes",
      title: "不同 λ 的泊松分布",
      caption: "拖动 $\\lambda$：$\\lambda$ 越小，分布紧靠 0 且右侧有长尾；$\\lambda$ 越大，分布越宽、越对称。虚线标出期望 $\\lambda$。",
    },
  ],
  interactives: [
    {
      id: "poissonLab",
      title: "互动实验：维修请求模拟器",
      description:
        "设置每小时平均请求数 λ（1、4、10 或自定义）、模拟小时数和统计区间（15 分钟 / 30 分钟 / 1 小时 / 8 小时）。观察时间轴上的请求事件、每个区间的请求数量柱图、理论概率分布与实际模拟频率，以及平均数与方差。",
    },
  ],
  cases: [
    {
      title: "客服中心每小时接到的电话数量",
      field: "客服运营",
      scenario: "平均每小时 30 个来电，来电随机且相互独立。主管想知道 5 分钟内无人来电的概率。",
      steps: [
        "5 分钟 = $\\dfrac{1}{12}$ 小时，$\\lambda=30\\times\\dfrac{1}{12}=2.5$。",
        "$P(X=0)=e^{-2.5}\\approx0.0821$。",
        "适用条件：来电率稳定；若上午 9 点高峰与中午差别很大，应分时段分别设置 $\\lambda$。",
      ],
      result: "约 8.2% 的 5 分钟时段没有电话，据此可以安排接线员轮休。",
    },
    {
      title: "设备每月发生的故障次数",
      field: "设备维护",
      scenario: "一台设备平均每月故障 0.5 次，故障相互独立。",
      steps: [
        "$\\lambda=0.5$，一个月没有故障的概率 $P(X=0)=e^{-0.5}\\approx0.6065$。",
        "至少故障 1 次：$1-0.6065=0.3935$。",
        "局限：如果设备老化后故障率逐月升高，$\\lambda$ 不再稳定，泊松模型会低估后期风险。",
      ],
      result: "新设备可以用泊松模型估计停机风险，老设备要更新 $\\lambda$ 或改用其他模型。",
    },
    {
      title: "网站每分钟收到的请求数量",
      field: "互联网运营",
      scenario: "网站平均每分钟收到 120 个请求，即平均每秒 2 个。",
      steps: [
        "1 秒内：$\\lambda=2$，没有请求的概率 $e^{-2}\\approx0.1353$。",
        "1 分钟内：$\\lambda=120$，$E(X)=D(X)=120$，标准差 $\\sqrt{120}\\approx10.95$。",
        "局限：用户常在整点集中访问（请求成批到来），实际方差往往远大于 120。",
      ],
      result: "泊松模型给出“最基础的波动水平”，实际数据若波动更大，说明存在集中访问。",
    },
    {
      title: "维护部门每天收到的维修工单数量",
      field: "运维管理",
      scenario: "平均每天收到 12 张工单。",
      steps: [
        "$E(X)=D(X)=12$，标准差 $\\sigma=\\sqrt{12}\\approx3.46$。",
        "大多数日子的工单数在 $12\\pm2\\sigma$，即大约 5 到 19 张之间。",
        "局限：周一、节假日后的积压工单会让单日工单数偏离泊松模型。",
      ],
      result: "可据此估计需要多少维修人手；对于周期性变化，应该按工作日 / 周末分别建模。",
    },
  ],
  exercises: [
    {
      id: "e29-1",
      level: "basic",
      question: "平均每小时收到 4 个维修请求（$\\lambda=4$）。一小时内一个请求也没有的概率 $P(X=0)$ 约为多少？",
      options: [
        { text: "0.0183", note: "$P(X=0)=e^{-4}\\approx0.0183$，正确。" },
        { text: "0.25", note: "没有依据：$1/4$ 不是泊松概率。" },
        { text: "0.9817", note: "这是至少 1 个请求的概率 $1-e^{-4}$。" },
      ],
      correctIndex: 0,
      explanation: "$P(X=0)=\\dfrac{e^{-4}4^0}{0!}=e^{-4}\\approx0.0183$。",
      verify: { expected: 0.0183156389, display: "0.0183" },
    },
    {
      id: "e29-2",
      level: "basic",
      question: "平均每小时收到 4 个请求。如果统计 30 分钟，泊松分布的参数 $\\lambda$ 应该取多少？",
      options: [
        { text: "2", note: "$\\lambda=4\\times0.5=2$，正确：区间缩短一半，平均次数也减半。" },
        { text: "4", note: "4 是每小时的平均次数，区间变了，$\\lambda$ 也要变。" },
        { text: "8", note: "区间缩短时 $\\lambda$ 应当变小，而不是变大。" },
      ],
      correctIndex: 0,
      explanation: "$\\lambda_{\\text{区间}}=\\lambda_{\\text{每小时}}\\times\\text{区间长度（小时）}=4\\times0.5=2$。",
      verify: { expected: 2, display: "2" },
    },
    {
      id: "e29-3",
      level: "application",
      question: "$\\lambda=4$ 时，一小时内恰好收到 2 个请求的概率 $P(X=2)$ 约为多少？",
      options: [
        { text: "0.1465", note: "$\\dfrac{e^{-4}\\times16}{2}\\approx0.1465$，正确。" },
        { text: "0.1954", note: "这是 $P(X=4)$ 或 $P(X=3)$，不是 $P(X=2)$。" },
        { text: "0.0733", note: "这是 $P(X=1)$。" },
      ],
      correctIndex: 0,
      explanation: "$P(X=2)=\\dfrac{e^{-4}4^2}{2!}=8e^{-4}\\approx8\\times0.018316=0.1465$。",
      verify: { expected: 0.1465251111, display: "0.1465" },
    },
    {
      id: "e29-4",
      level: "comprehensive",
      question: "平均每小时 4 个请求。15 分钟内至少收到 1 个请求的概率约为多少？",
      options: [
        { text: "0.6321", note: "15 分钟 $\\lambda=1$，$P(X\\geq1)=1-e^{-1}\\approx0.6321$，正确。" },
        { text: "0.3679", note: "这是 15 分钟内一个请求都没有的概率 $e^{-1}$。" },
        { text: "0.9817", note: "这是 1 小时内至少 1 个请求的概率，区间弄错了。" },
      ],
      correctIndex: 0,
      explanation: "先换算 $\\lambda=4\\times0.25=1$，再用对立事件：$P(X\\geq1)=1-P(X=0)=1-e^{-1}\\approx0.6321$。",
      verify: { expected: 0.6321205588, display: "0.6321" },
    },
    {
      id: "e29-5",
      level: "comprehensive",
      question: "下面哪种情况最不适合直接使用泊松分布？",
      options: [
        { text: "稳定运行的网站，统计每分钟收到的请求数", note: "平均发生率稳定、事件近似独立，适合泊松模型。" },
        { text: "客服中心上午高峰与凌晨来电率相差十倍，却用全天平均值统计某一小时的来电数", note: "平均发生率不稳定，违反泊松假设；应该分时段建立不同的 $\\lambda$。" },
        { text: "统计设备每月的故障次数，故障随机且独立发生", note: "固定区间内的随机事件次数，适合泊松模型。" },
      ],
      correctIndex: 1,
      explanation: "泊松模型要求平均发生率在统计期内稳定。发生率有明显高峰低谷时，应分段处理。",
      verify: { expected: 1, display: "相差十倍" },
    },
  ],
  summary: {
    concepts: [
      "泊松分布用来描述固定时间（空间）区间内随机事件发生的次数，只有一个参数 $\\lambda$。",
      "$P(X=k)=\\dfrac{e^{-\\lambda}\\lambda^k}{k!}$；$\\lambda=4$ 时 $P(0)=0.0183$，$P(2)=0.1465$，$P(4)=0.1954$，$P(8)=0.0298$。",
      "期望与方差都等于 $\\lambda$。",
      "时间区间改变时，$\\lambda$ 按区间长度等比例调整。",
    ],
    formulas: ["P(X=k)=\\dfrac{e^{-\\lambda}\\lambda^k}{k!}", "E(X)=\\lambda", "D(X)=\\lambda", "\\lambda_{\\text{区间}}=\\lambda_{\\text{每小时}}\\times t"],
    conditions: [
      "统计的是固定区间内的事件次数。",
      "平均发生率稳定。",
      "事件相互独立，不成批发生。",
    ],
    pitfalls: [
      "改变统计时间后忘记重新计算 $\\lambda$。",
      "把所有计数数据都当成泊松分布，忽略高峰低谷、成批到达、计数上限等情况。",
      "混淆 $\\lambda$（平均次数）与 $k$（实际次数）。",
    ],
  },
  next: {
    title: "第 30 课：离散分布综合比较",
    reason: "现在我们已经学了四个重要的离散分布：二项、几何、超几何、泊松。面对真实的生产问题，要先判断问题的结构，再选择模型。",
    questions: [
      "固定次数的检测、等待首次成功、不放回抽样、固定时间内的事件次数，各用哪种分布？",
      "怎样根据“是否独立、是否放回、次数是否固定”做出判断？",
    ],
  },
};
