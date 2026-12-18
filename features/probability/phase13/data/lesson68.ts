import type { Phase13LessonContent } from "../types";

export const lesson68: Phase13LessonContent = {
  id: 68,
  title: "正态近似二项分布",
  english: "Normal Approximation to Binomial",
  question: "1000 件里至多 930 件合格的概率怎么估？",
  intro: {
    scenario:
      "贴片产线一次投料 $n=1000$ 件，历史合格概率 $p=0.95$。质检关心极端低合格：例如合格件数 $X\\le 930$ 是否该停线？$X$ 精确服从 $B(1000,0.95)$，求和 931 项 PMF 费时。CLT 给出 $X\\approx N(np,np(1-p))$，即 $N(950,47.5)$，再用连续性修正把整数计数换成连续正态。",
    question:
      "$n=1000,p=0.95$ 时 $E(X)$、$\\mathrm{SD}(X)$ 是多少？$P(X\\le 930)$ 的近似值（含连续性修正）约为多少？与 $k=930$ 对应的 $Z$ 是多少？",
    thinking: [
      "均值 $np$ 与方差 $np(1-p)$ 如何代入？",
      "查 $P(X\\le 930)$ 为什么用 930.5 而不是 930？",
      "$p$ 接近 1 时近似还可靠吗？",
    ],
    reveal:
      "$\\mu=np=950$，$\\sigma=\\sqrt{np(1-p)}=\sqrt{47.5}\\approx 6.89$。连续性修正：$P(X\\le 930)\\approx \\Phi\\!\\left(\\dfrac{930.5-950}{6.89}\\right)\\approx \\Phi(-2.83)\\approx 0.0028$（极低，属异常低合格）。$np$ 与 $n(1-p)$ 都较大（此处 np=950 与 n(1-p)=50）时近似通常可用。精确 CDF 与近似在同一数量级，但计算靠正态更快。",
  },
  analysis: {
    problems: [
      "二项何时近似正态？经验条件是什么？",
      "连续性修正如何作用于 $P(X\\le k)$？",
      "$n=1000,p=0.95,k=930$ 在产线意味着什么？",
    ],
    reasons: [
      "常用 $np\\ge 5$ 且 $n(1-p)\\ge 5$；本例 950 与 50 均满足（方差为 47.5）。",
      "离散计数用 $k+0.5$ 作上尾边界：把“930 及更小”整块并入左尾。",
      "930 件合格 = 70 件不良，远低于期望 50 件不良，停线调查合理。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：$B(1000,0.95)$ 的核心参数",
        headers: ["量", "公式", "数值"],
        rows: [
          ["$n$", "—", "1000"],
          ["$p$", "—", "0.95"],
          ["$\\mu=np$", "$1000\\times 0.95$", "950"],
          ["$\\sigma$", "$\\sqrt{np(1-p)}$", "$\\sqrt{47.5}\\approx 6.89$"],
          ["期望不良 $n(1-p)$", "", "50"],
        ],
        highlightRows: [2, 3],
        note: "合格件数集中在 950 附近，$\pm 14$（约 $2\\sigma$）约在 936–964。",
      },
      {
        title: "表 2：$k=930$ 附近的 PMF 近似（正态密度尺度）",
        headers: ["$k$", "与 $\\mu$ 差", "$Z=(k-\\mu)/\\sigma$", "直觉"],
        rows: [
          ["940", "−10", "−1.41", "略低，仍常见"],
          ["930", "−20", "−2.83", "明显偏低"],
          ["920", "−30", "−4.24", "极罕见"],
          ["950", "0", "0", "最可能附近"],
        ],
        highlightRows: [1],
        note: "930 比均值低约 2.83 个 $\\sigma$，尾概率很小。",
      },
      {
        title: "表 3：$P(X\\le 930)$ 精确与正态近似（教学数值）",
        headers: ["方法", "计算要点", "结果"],
        rows: [
          ["精确（软件/递推）", "$\\sum_{k=0}^{930}P(X=k)$", "约 0.00233"],
          ["正态 + 修正", "$\\Phi((930.5-950)/6.89)$", "约 0.00233"],
          ["正态无修正", "$\\Phi((930-950)/6.89)$", "约 0.00257"],
        ],
        highlightRows: [0, 1],
        note: "含修正时与精确更接近；无修正略高估左尾。",
      },
      {
        title: "表 4：不同阈值（近似 + 修正）",
        headers: ["事件", "修正边界", "$Z$", "约 $P$"],
        rows: [
          ["$X\\le 940$", "940.5", "−1.34", "0.09"],
          ["$X\\le 930$", "930.5", "−2.83", "0.0028"],
          ["$X\\ge 960$", "959.5", "+1.34", "0.09"],
        ],
        highlightRows: [1],
        note: "对称性：940 与 960 关于 950 对称，尾概率相近。",
      },
    ],
    observations: [
      "大 $n$、$p$ 不极端时，正态近似计算快、结果够准。",
      "连续性修正改善 $P(X\\le k)$ 一类问题。",
      "930/1000 合格 = 不良率 7%，远高于 5%，应触发工程处置。",
    ],
  },
  knowledge: [
    {
      id: "k68-1",
      title: "二项 → 正态",
      paragraphs: [
        "$X\\sim B(n,p)$，则 $E(X)=np$，$\\mathrm{Var}(X)=np(1-p)$。",
        "近似 $X\\approx N(np,np(1-p))$，与 $X$ 是 $n$ 个伯努利之和、CLT 一致。",
      ],
    },
    {
      id: "k68-2",
      title: "适用条件",
      paragraphs: [
        "经验：$np\\ge 5$ 且 $n(1-p)\\ge 5$。",
        "本课 950 与 50 均达标；$p=0.99$、$n=100$ 则要检查失败次数 $n(1-p)$。",
      ],
    },
    {
      id: "k68-3",
      title: "连续性修正",
      paragraphs: [
        "$P(X\\le k)\\approx \\Phi\\!\\left(\\dfrac{k+0.5-\\mu}{\\sigma}\\right)$。",
        "$P(X\\ge k)\\approx 1-\\Phi\\!\\left(\\dfrac{k-0.5-\\mu}{\\sigma}\\right)$。",
        "把整数柱当作占用 $[k-0.5,k+0.5]$ 的宽度。",
      ],
    },
    {
      id: "k68-4",
      title: "标准化 $Z$",
      paragraphs: [
        "$Z=(X-\\mu)/\\sigma$，近似 $N(0,1)$。",
        "$k=930$ 用 930.5 代入：$Z\\approx -2.83$。",
      ],
    },
    {
      id: "k68-5",
      title: "与合格/不良的换算是",
      paragraphs: [
        "合格 $X$ 与不良 $Y=n-X$：$E(Y)=50$。",
        "$X\\le 930 \\Leftrightarrow Y\\ge 70$，偏离期望 20 件不良。",
      ],
    },
    {
      id: "k68-6",
      title: "何时仍要精确",
      paragraphs: [
        "小 $n$、$p$ 接近 0 或 1 且 $np$ 小、法律取证要求极高精度时，用精确二项或 Poisson。",
        "本课批量 1000 件用正态足够做警报。",
      ],
      tip: {
        kind: "warn",
        text: "近似是近似；边界案例要对照精确或模拟。",
      },
    },
  ],
  derivations: [
    {
      title: "均值与标准差",
      steps: [
        { text: "期望：", tex: ["\\mu=np=1000\\times 0.95=950"] },
        { text: "标准差：", tex: ["\\sigma=\\sqrt{np(1-p)}=\\sqrt{1000\\times 0.05}=\sqrt{47.5}\\approx 6.89"] },
      ],
      conclusion: "合格件数分布集中在 950±7。",
    },
    {
      title: "$P(X\\le 930)$ 带修正",
      steps: [
        { text: "修正上界：", tex: ["x=930.5"] },
        { text: "$Z$：", tex: ["Z=\\dfrac{930.5-950}{\sqrt{47.5}}\\approx -2.83"] },
        { text: "概率：", tex: ["P(X\\le 930)\\approx \\Phi(-2.83)\\approx 0.0028"] },
      ],
      conclusion: "极低概率事件；产线应排查而非当作噪声。",
    },
    {
      title: "无修正的偏差方向",
      steps: [
        { text: "用 930：", tex: ["Z=\\dfrac{930-950}{\sqrt{47.5}}\\approx -2.83"] },
        { text: "略大于左尾概率，趋于高估 $P(X\\le 930)$。", tex: [] },
      ],
      conclusion: "整数边界加 0.5 是常规修正。",
    },
  ],
  formulas: [
    {
      title: "正态近似",
      latex: "X \\approx N\\bigl(np,\\; np(1-p)\\bigr)",
      symbols: [
        { symbol: "n,p", meaning: "1000 与 0.95" },
      ],
      substitution: ["\\mu=950", "\sigma^2=47.5"],
      explanation: "先算 $\mu,\\sigma$，再处理概率。",
    },
    {
      title: "连续性修正（下尾）",
      latex: "P(X\\le k) \\approx \\Phi\\!\\left(\\dfrac{k+0.5-np}{\\sqrt{np(1-p)}}\\right)",
      symbols: [
        { symbol: "k", meaning: "930" },
      ],
      substitution: ["k=930", "Z\\approx -2.83"],
      explanation: "查标准正态 CDF。",
    },
    {
      title: "单点概率近似",
      latex: "P(X=k) \\approx \\Phi(k+0.5) - \\Phi(k-0.5)",
      symbols: [],
      substitution: ["P(X=k)\\approx\\Phi(k+0.5)-\\Phi(k-0.5)"],
      explanation: "画 binom-vs-normal 图时用。",
    },
  ],
  figures: [
    {
      id: "binom-vs-normal",
      title: "二项柱形与正态曲线",
      caption:
        "$B(1000,0.95)$ 在 k=930 到 970 的柱形，叠加 $N(950,47.5)$ 密度。柱顶略阶梯，曲线平滑穿过柱心；尾部 930 以下几乎没有质量。",
    },
    {
      id: "continuity-correction",
      title: "连续性修正示意",
      caption:
        "对 $P(X\\le 930)$，把 930 的柱视为延伸到 930.5；阴影到 930.5 为止再交给正态 CDF。对比无修正时边界差 0.5 个单位造成的概率差。",
    },
  ],
  interactive: {
    id: "binomialNormalLab",
    title: "互动实验：精确 vs 正态",
    description:
      "调节 $n,p$（默认 1000,0.95）与阈值 $k$（默认 930）。并排显示精确 $P(X\\le k)$、带修正与不带修正的正态近似、$np$ 与 $n(1-p)$ 是否达标；图表叠加柱形与曲线。",
  },
  cases: [
    {
      title: "批次合格数过低停线",
      field: "电子制造",
      scenario: "1000 件仅 930 件合格。",
      steps: [
        "算 $\mu=950$，$P(X\\le 930)\\approx 0.28\\%$。",
        "若 α=1%，应停线查锡膏/炉温。",
      ],
      result: "正态近似快速给出罕见度，支撑停线决策。",
    },
    {
      title: "预报 Upper 控制限",
      field: "SPC",
      scenario: "用 $\mu\\pm 3\\sigma$ 作合格件数带：约 929–971。",
      steps: [
        "近似 $3\\sigma\\approx 21.2$。",
        "出带即调查；930 刚好在带外下侧。",
      ],
      result: "离散计数也可用正态近似建控制限（大 $n$）。",
    },
    {
      title: "审计报告写近似",
      field: "客户沟通",
      scenario: "需说明 $P(X\\le 930)$ 计算方法。",
      steps: [
        "列精确与修正近似，两者约 0.0023。",
        "注明 $np,n(1-p)$ 条件满足。",
      ],
      result: "透明写明近似条件，避免争议。",
    },
  ],
  exercises: [
    {
      id: "e68-1",
      level: "basic",
      question: "$n=1000,p=0.95$。$E(X)=np$ 等于多少？",
      options: [
        { text: "950", note: "$1000\\times 0.95$，正确。" },
        { text: "50", note: "这是期望不良件数 $n(1-p)$。" },
        { text: "0.95", note: "这是 $p$，不是期望。" },
      ],
      correctIndex: 0,
      explanation: "$E(X)=np=950$。",
      verify: { expected: 950, display: "950" },
    },
    {
      id: "e68-2",
      level: "application",
      question: "同上，$\\sigma=\\sqrt{np(1-p)}$ 约为多少？（保留两位小数）",
      options: [
        { text: "6.89", note: "$\sqrt{47.5}\\approx 6.89$，正确。" },
        { text: "22.36", note: "误用 $np$ 开方。" },
        { text: "0.22", note: "误用 $\\sqrt{p(1-p)/n}$。" },
      ],
      correctIndex: 0,
      explanation: "$\\sigma=\sqrt{47.5}\\approx 6.89$。",
      verify: { expected: 6.89, display: "6.89" },
    },
    {
      id: "e68-3",
      level: "comprehensive",
      question: "$P(X\\le 930)$ 用连续性修正后，$Z$ 约为多少？（两位小数）",
      options: [
        { text: "-2.83", note: "$(930.5-950)/\sqrt{47.5}\\approx -2.83$，正确。" },
        { text: "-2.83", note: "无修正用 930 得到。" },
        { text: "-0.20", note: "误用 $\\sigma=50$。" },
      ],
      correctIndex: 0,
      explanation: "$Z=(930.5-950)/\sqrt{47.5}\\approx -2.83$。",
      verify: { expected: -2.83, display: "-2.83" },
    },
  ],
  summary: {
    concepts: [
      "$B(n,p)$ 大 $n$ 时近似 $N(np,np(1-p))$。",
      "连续性修正：$\\le k$ 用 $k+0.5$。",
      "$n=1000,p=0.95,k=930$ 属异常低合格。",
    ],
    formulas: [
      "\\mu=np,\\;\\sigma=\\sqrt{np(1-p)}",
      "P(X\\le k)\\approx \\Phi\\!\\left(\\dfrac{k+0.5-\\mu}{\\sigma}\\right)",
    ],
    conditions: ["$np\\ge 5$ 且 $n(1-p)\\ge 5$（经验）", "独立、固定 $p$"],
    pitfalls: [
      "忘记 ±0.5 修正。",
      "$p$ 极接近 1 时忽视 $n(1-p)$ 太小。",
      "把近似概率当精确法律证据不加说明。",
    ],
  },
  next: {
    title: "第 69 课：随机模拟与蒙特卡洛",
    reason: "正态近似解决“大批量计数”；更复杂的几何概率或难解析模型，用蒙特卡洛 $\\hat P=M/N$ 估计。",
    questions: ["如何用投点估计 $\\pi$？", "估计量的标准误怎么算？", "模拟次数与误差关系？"],
  },
};