import type { Phase12LessonContent } from "../types";

export const lesson62: Phase12LessonContent = {
  id: 62,
  title: "依概率收敛",
  english: "Convergence in Probability",
  question: "频率为什么逐渐稳定？",
  intro: {
    scenario:
      "上一课的硬币实验里，正面频率从 0.70 走到 0.5036，看上去“越来越稳”。质检员把同一想法用到轴径：样本均值在 100 mm 上下画一条宽度为 $2\\varepsilon$ 的带子，问平均尺寸掉出带子的机会有多大。车间里有人反驳：我亲眼看见频率从 0.51 又跳回 0.54，所以根本没有稳定。要把“逐渐稳定”说清楚，必须区分两件事——某一条曲线的跳动，以及“跳得太远”的概率。",
    question:
      "所谓频率逐渐稳定，是不是 $f_n$ 最终等于 $p$？数学上怎样用概率写出“$\\bar X_n$ 靠近 $\\mu$”？",
    thinking: [
      "如果某一次实验的频率先靠近 0.5 又离开一点，算不算违反稳定？",
      "误差门槛 $\\varepsilon$ 是实验结束后再挑一个很小的数，还是事先定好？",
      "$P(|f_n-p|<\\varepsilon)$ 接近 1，和“$f_n$ 已经等于 $p$”是一回事吗？",
      "样本均值落在 $(100-\\varepsilon,\\,100+\\varepsilon)$ 里面，这条带在图上长什么样？",
    ],
    reveal:
      "依概率收敛的定义：随机变量序列 $Y_n$ 依概率收敛到常数 $c$，是指对每一个固定的 $\\varepsilon>0$，都有 $P(|Y_n-c|\\ge\\varepsilon)\\to 0$，等价于 $P(|Y_n-c|<\\varepsilon)\\to 1$。大数定律就是 $\\bar X_n\\xrightarrow{P}\\mu$。频率逐渐稳定，是因为对任意一条围绕 $p$ 的误差带，频率掉出带子的概率趋向 0，而不是因为每一条折线都单调、也不是因为有限次之后频率精确等于 $p$。",
  },
  analysis: {
    problems: [
      "依概率收敛 $Y_n\\xrightarrow{P}c$ 的定义是什么？两个等价写法分别强调什么？",
      "为什么 $\\varepsilon$ 必须先固定，再让 $n\\to\\infty$？",
      "单条频率曲线回跳时，定义为什么仍然可以成立？",
      "把定义用到硬币频率和长度样本均值上，误差带怎样读？",
    ],
    reasons: [
      "$P(|Y_n-c|\\ge\\varepsilon)\\to 0$ 强调“坏事件变少”；$P(|Y_n-c|<\\varepsilon)\\to 1$ 强调“落在带内变成几乎必然”。两式相差的是互补事件，完全等价。",
      "若允许 $\\varepsilon$ 跟着 $n$ 变小，例如总取 $\\varepsilon=1/n$，则“掉出带子”可能并不趋向 0。定义要求：不论带子划得多窄，只要它的宽度固定，足够大的 $n$ 都能把越界概率压下去。",
      "概率是对许多次重复实验而言的。一条路径可以回跳；在所有可能路径里，回跳幅度超过 $\\varepsilon$ 的那些路径所占的比例会变小。",
      "硬币：$c=p=1/2$，带为 $(p-\\varepsilon,\\,p+\\varepsilon)$。长度：$c=\\mu=100$，带为 $(100-\\varepsilon,\\,100+\\varepsilon)$。样本均值掉出这条带的概率趋向 0。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：同一条硬币路径上的偏差（$p=0.5$）",
        headers: ["$n$", "频率 $f_n$", "偏差 $|f_n-0.5|$", "是否超出 $\\varepsilon=0.05$ 的带", "是否超出 $\\varepsilon=0.02$ 的带"],
        rows: [
          ["10", "0.700", "0.200", "超出", "超出"],
          ["50", "0.560", "0.060", "超出", "超出"],
          ["200", "0.540", "0.040", "带内", "超出"],
          ["1000", "0.518", "0.018", "带内", "带内"],
          ["10000", "0.5036", "0.0036", "带内", "带内"],
        ],
        highlightRows: [2, 3],
        note: "$\\varepsilon=0.05$ 的带是 $(0.45,\\,0.55)$；$\\varepsilon=0.02$ 的带是 $(0.48,\\,0.52)$。带子越窄，需要更大的 $n$ 才进入带内。进入之后仍可能再跳出去，只是越来越不容易。",
      },
      {
        title: "表 2：重复实验中，频率越出 $\\varepsilon$ 带的比例（示意统计）",
        headers: ["$n$", "重复实验组数", "$\\varepsilon=0.05$ 时越界比例", "$\\varepsilon=0.02$ 时越界比例"],
        rows: [
          ["50", "200 组", "0.48", "0.72"],
          ["200", "200 组", "0.16", "0.42"],
          ["1000", "200 组", "0.02", "0.18"],
          ["10000", "200 组", "0.00", "0.04"],
        ],
        highlightRows: [3],
        note: "表中比例是“越界这件事发生的频繁程度”，用来近似 $P(|f_n-p|\\ge\\varepsilon)$。$n$ 增大时两列都下降。窄带（0.02）下降得更慢，但仍然走向 0。",
      },
      {
        title: "表 3：长度样本均值与误差带（$\\mu=100\\,\\text{mm}$）",
        headers: ["$\\varepsilon$（mm）", "带区间", "某次 $\\bar x$", "偏差", "是否在带内"],
        rows: [
          ["1.0", "$(99,\\,101)$", "100.42（$n=5$）", "0.42", "在带内"],
          ["0.5", "$(99.5,\\,100.5)$", "100.42（$n=5$）", "0.42", "在带内"],
          ["0.20", "$(99.80,\\,100.20)$", "100.42（$n=5$）", "0.42", "越界"],
          ["0.20", "$(99.80,\\,100.20)$", "100.06（$n=100$）", "0.06", "在带内"],
          ["0.05", "$(99.95,\\,100.05)$", "100.06（$n=100$）", "0.06", "越界"],
        ],
        highlightRows: [3],
        note: "同一次 $\\bar x=100.42$ 对宽带“合格”、对窄带“越界”。所以必须先声明 $\\varepsilon$，再谈收敛。$n=100$ 的 100.06 能进入 $\\pm 0.20$ 的带，仍可能出 $\\pm 0.05$ 的带。",
      },
      {
        title: "表 4：三种“靠近”的比较",
        headers: ["说法", "数学对象", "对单条曲线的要求"],
        rows: [
          ["依概率收敛", "$P(|Y_n-c|\\ge\\varepsilon)\\to 0$", "不要求每一条都单调，只要求越界比例 $\\to 0$"],
          ["数值上恰好相等", "$Y_n=c$", "有限的 $n$ 一般做不到，定义也不要求"],
          ["几乎必然收敛", "几乎每一条路径都收敛", "比依概率更强；弱大数定律用的是依概率"],
        ],
        note: "本阶段的大数定律按依概率收敛来理解。几乎必然收敛是强大数定律，本课只作对比，不作为计算要求。",
      },
    ],
    observations: [
      "$n=200$ 时频率 0.540 已经进入 $\\varepsilon=0.05$ 的带，但仍在 $\\varepsilon=0.02$ 的带外：窄带更严格。",
      "200 组重复实验里，$\\varepsilon=0.05$ 的越界比例从 $n=50$ 的 0.48 降到 $n=10000$ 的 0，这就是 $P(|f_n-p|\\ge\\varepsilon)\\to 0$ 的实验版本。",
      "长度 100.06 mm 与 $\\mu$ 只差 0.06 mm：对 $\\varepsilon=0.20$ 在带内，对 $\\varepsilon=0.05$ 仍越界。稳定与否取决于事先指定的带。",
      "依概率收敛允许路径回跳，不允许“越界的概率停在一个正数上不再下降”。",
    ],
  },
  knowledge: [
    {
      id: "k62-1",
      title: "定义：依概率收敛",
      paragraphs: [
        "设 $Y_n$ 是一列随机变量，$c$ 是常数。称 $Y_n$ 依概率收敛到 $c$，记作 $Y_n\\xrightarrow{P}c$，如果对每一个 $\\varepsilon>0$，",
        "$\\lim_{n\\to\\infty}P(|Y_n-c|\\ge\\varepsilon)=0$。",
        "互补事件给出等价形式：$\\lim_{n\\to\\infty}P(|Y_n-c|<\\varepsilon)=1$。也就是说，落在区间 $(c-\\varepsilon,\\,c+\\varepsilon)$ 内的概率趋向 1。",
      ],
      terms: [
        { term: "$Y_n\\xrightarrow{P}c$", meaning: "$Y_n$ 依概率收敛到 $c$" },
        { term: "$\\varepsilon$-带", meaning: "区间 $(c-\\varepsilon,\\,c+\\varepsilon)$，半宽为 $\\varepsilon$" },
      ],
    },
    {
      id: "k62-2",
      title: "频率稳定就是依概率收敛",
      paragraphs: [
        "取 $Y_n=f_n$，$c=p$。频率逐渐稳定的含义是：不论 $\\varepsilon$ 取 0.05 还是 0.02，只要它是固定的正数，就越界概率趋向 0。",
        "表 1 的一条路径最终进入了两条带；表 2 的许多组实验表明，还没进入的那些组所占比例在下降。定义要的是表 2 这种“比例 $\\to 0$”，表 1 只是其中一条示意图。",
      ],
      tip: {
        kind: "hint",
        text: "读图时先画两条水平线 $p-\\varepsilon$ 与 $p+\\varepsilon$。频率折线夹在两条线之间，就是这次实验“在带内”。",
      },
    },
    {
      id: "k62-3",
      title: "样本均值的误差带",
      paragraphs: [
        "产线上取 $Y_n=\\bar X_n$，$c=\\mu=100$。$\\varepsilon=0.20\\,\\text{mm}$ 表示允许平均尺寸落在 99.80 mm 到 100.20 mm 之间。",
        "大数定律写成：$P\\big(|\\bar X_n-100|\\ge 0.20\\big)\\to 0$。换成任意别的正数 $\\varepsilon$ 也同样成立。因此“逐渐稳定”不是只对某一个公差成立。",
      ],
    },
    {
      id: "k62-4",
      title: "先固定 $\\varepsilon$，再让 $n$ 增大",
      paragraphs: [
        "定义里的量词顺序是：对任意 $\\varepsilon>0$，存在趋势 $n\\to\\infty$ 使越界概率变小。不能先看完数据再把 $\\varepsilon$ 定成比本次偏差还小，然后声称“没有收敛”。",
        "反过来，也不能把某一次已经落进宽带的结果，说成对所有更窄的带都已经成功。$n=5$ 的 100.42 mm 在 $\\pm 0.5$ 内，不在 $\\pm 0.2$ 内。",
      ],
      tip: {
        kind: "warn",
        text: "有限的 $n$ 只能给出“这次在不在带内”。趋向 0 是极限语句，必须看 $n$ 增大时越界概率的变化，不能用一组数据代替极限。",
      },
    },
    {
      id: "k62-5",
      title: "回跳为什么不推翻定义",
      paragraphs: [
        "假设三组实验在相邻的三个 $n$ 上，偏差分别是 0.08、0.03、0.05。中间更小、后来又变大，这是一条路径的起伏。",
        "依概率收敛比较的是同一批 $n$ 上、许多组实验的越界比例。只要这个比例随着 $n$ 走向 0，个别组从 0.03 弹回 0.05 并不构成反例。",
      ],
    },
    {
      id: "k62-6",
      title: "和“几乎必然收敛”只做一个区分",
      paragraphs: [
        "几乎必然收敛说的是：除去一个概率为 0 的例外集合，每一条路径本身都收敛到 $c$。它比依概率收敛更强。",
        "本课和上一课的弱大数定律使用依概率收敛就够了。看到频率折线偶发跳出窄带，先检查越界概率是否仍在下降，不要把它理解成“路径必须锁死在 $p$ 上”。",
      ],
    },
  ],
  derivations: [
    {
      title: "两种写法为什么等价",
      steps: [
        { text: "越界与在带内是互补事件：", tex: ["P(|Y_n-c|\\ge\\varepsilon)+P(|Y_n-c|<\\varepsilon)=1"] },
        { text: "若越界概率趋向 0，则带内概率趋向 1：", tex: ["P(|Y_n-c|<\\varepsilon)=1-P(|Y_n-c|\\ge\\varepsilon)\\to 1-0=1"] },
        { text: "因此定义可以写成任一形式：", tex: ["Y_n\\xrightarrow{P}c\\iff P(|Y_n-c|\\ge\\varepsilon)\\to 0"] },
      ],
      conclusion: "“坏事件消失”和“好事件变成几乎必然”是同一句话。频率稳定就写成 $P(|f_n-p|\\ge\\varepsilon)\\to 0$。",
    },
    {
      title: "用表 1 判断是否越出误差带",
      steps: [
        { text: "$n=200$，$f_n=0.540$，$p=0.5$：", tex: ["|0.540-0.5|=0.040"] },
        { text: "与 $\\varepsilon=0.05$ 比较：$0.040<0.05$，落在 $(0.45,\\,0.55)$ 内。", tex: ["0.040<0.05"] },
        { text: "与 $\\varepsilon=0.02$ 比较：$0.040>0.02$，落在带外。", tex: ["|f_n-p|-\\varepsilon=0.040-0.020=0.020"] },
        { text: "$n=1000$ 时偏差 $0.018$，两条带都满足 $0.018<\\varepsilon$。", tex: ["|0.518-0.5|=0.018"] },
      ],
      conclusion: "同一频率对宽带可以落在带内、对窄带仍然越界。次数增大到 1000 后，这条路径连 0.02 的窄带也进去了。",
    },
    {
      title: "长度均值落在 $\\varepsilon=0.20$ 带内的一次核对",
      steps: [
        { text: "带为 $100\\pm 0.20$，即 $(99.80,\\,100.20)$。", tex: ["\\varepsilon=0.20,\\qquad \\mu=100"] },
        { text: "$n=5$ 的均值 100.42：", tex: ["|100.42-100|=0.42>0.20"] },
        { text: "$n=100$ 的均值 100.06：", tex: ["|100.06-100|=0.06<0.20"] },
      ],
      conclusion: "件数从 5 增到 100，这一次抽检从带外进入带内。依概率收敛还要求：这种“仍在带外”的抽检在大量重复中所占比例趋向 0。",
    },
    {
      title: "一个会随 $n$ 下降的越界上界（预告切比雪夫）",
      intro: "均匀硬币 $\\mathrm{Var}(f_n)=1/(4n)$。下一课会证明 $P(|f_n-p|\\ge\\varepsilon)\\le 1/(4n\\varepsilon^2)$。这里先代入，看上界怎样趋向 0。",
      steps: [
        { text: "取 $\\varepsilon=0.02$，$n=10000$：", tex: ["\\dfrac{1}{4n\\varepsilon^2}=\\dfrac{1}{4\\times 10000\\times 0.0004}=\\dfrac{1}{16}=0.0625"] },
        { text: "再把次数增到 $n=100000$，上界再缩小 10 倍：", tex: ["\\dfrac{1}{4\\times 100000\\times 0.0004}=0.00625"] },
        { text: "因此：", tex: ["0\\le P(|f_n-p|\\ge 0.02)\\le \\dfrac{1}{4n\\varepsilon^2}\\to 0"] },
      ],
      conclusion: "上界趋向 0，夹在中间的越界概率也趋向 0。这就是“频率依概率收敛到 $1/2$”的一种定量理由。上界偏保守，真正的越界概率通常更小。",
    },
  ],
  formulas: [
    {
      title: "依概率收敛的定义",
      latex: "Y_n\\xrightarrow{P}c\\iff \\forall\\varepsilon>0,\\ P(|Y_n-c|\\ge\\varepsilon)\\to 0",
      symbols: [
        { symbol: "Y_n", meaning: "第 $n$ 次实验得到的估计（频率或样本均值）" },
        { symbol: "c", meaning: "收敛目标，常数" },
        { symbol: "\\varepsilon", meaning: "事先固定的误差半宽" },
      ],
      substitution: ["f_n\\xrightarrow{P}0.5", "\\bar X_n\\xrightarrow{P}100"],
      explanation: "对每一个正的误差带，越界概率都趋向 0。",
    },
    {
      title: "等价形式：带内概率趋向 1",
      latex: "P(|Y_n-c|<\\varepsilon)\\to 1",
      symbols: [
        { symbol: "(c-\\varepsilon,\\,c+\\varepsilon)", meaning: "误差带" },
      ],
      substitution: ["P(|f_n-0.5|<0.05)\\to 1", "P(|\\bar X_n-100|<0.20)\\to 1"],
      explanation: "“越界概率 $\\to 0$”与“带内概率 $\\to 1$”是互补关系。",
    },
    {
      title: "大数定律的依概率写法",
      latex: "\\bar X_n\\xrightarrow{P}\\mu",
      symbols: [
        { symbol: "\\bar X_n", meaning: "样本均值；硬币时就是频率 $f_n$" },
        { symbol: "\\mu", meaning: "总体均值或理论概率" },
      ],
      substitution: ["\\mu=p=\\dfrac12", "\\mu=100\\ \\text{mm}"],
      explanation: "上一课的“稳定”就是这个箭头。",
    },
    {
      title: "硬币频率的一个越界上界",
      latex: "P\\left(|f_n-p|\\ge\\varepsilon\\right)\\le\\dfrac{p(1-p)}{n\\varepsilon^2}",
      symbols: [
        { symbol: "p(1-p)", meaning: "单次伯努利方差；均匀硬币为 $1/4$" },
      ],
      substitution: ["p=\\dfrac12,\\ \\varepsilon=0.02,\\ n=10000", "\\dfrac{1/4}{10000\\times 0.0004}=0.0625"],
      explanation: "上界随 $n$ 趋向 0，所以越界概率趋向 0。推导来自切比雪夫不等式，下一课专门讲。",
    },
  ],
  figures: [
    {
      id: "convergence-prob",
      title: "越界概率随次数下降",
      caption:
        "横轴为 $n$，纵轴为越界比例，用来近似 $P(|f_n-p|\\ge\\varepsilon)$。$\\varepsilon=0.05$ 与 $\\varepsilon=0.02$ 两条曲线都下降并走向 0；窄带的曲线更高、降得更慢。这就是依概率收敛：$n\\to\\infty$ 时越界概率趋向 0。",
    },
    {
      id: "epsilon-band",
      title: "频率曲线与 $\\varepsilon$ 误差带",
      caption:
        "在频率—次数图上画出水平线 $p-\\varepsilon$ 与 $p+\\varepsilon$（均匀硬币 $p=0.5$）。阴影带的半宽就是 $\\varepsilon$。折线在带内表示这次实验满足 $|f_n-p|<\\varepsilon$。$n$ 小的时候折线经常穿出带子；$n$ 大了以后大部分时间留在带内，偶发穿出的机会变少。",
    },
  ],
  interactive: {
    id: "convergenceLab",
    title: "互动实验：误差带与越界概率",
    description:
      "调节误差半宽 $\\varepsilon$、正面概率 $p$ 和实验次数 $n$，画出频率折线以及水平误差带 $(p-\\varepsilon,\\,p+\\varepsilon)$。同时用多组重复实验估计越界比例 $\\widehat P(|f_n-p|\\ge\\varepsilon)$，并对照上界 $p(1-p)/(n\\varepsilon^2)$。把 $\\varepsilon$ 调小会看到带子变窄、越界比例上升；把 $n$ 加大会看到越界比例下降。也可把目标改成产线均值 $\\mu=100$，观察 $\\bar X_n$ 是否落入 $(100-\\varepsilon,\\,100+\\varepsilon)$。",
  },
  cases: [
    {
      title: "给频率曲线加验收带",
      field: "质量培训",
      scenario: "教员规定：均匀硬币的频率只要落在 $0.50\\pm 0.02$ 内，就认为这次演示“已经稳定”。学员在 $n=200$ 时得到 0.540，质疑标准。",
      steps: [
        "先写出 $\\varepsilon=0.02$，带为 $(0.48,\\,0.52)$。",
        "计算 $|0.540-0.50|=0.040>0.02$，这次确实越界。",
        "说明定义并没有要求 $n=200$ 就必须进带，而是要求越界概率随 $n$ 趋向 0。把演示延长到 1000 次以上再验收。",
      ],
      result: "稳定是极限意义下的越界概率，不是某一个中等 $n$ 的一次成功或失败。",
    },
    {
      title: "平均尺寸的公差带",
      field: "过程审核",
      scenario: "工艺规定抽检平均必须落在 $100\\pm 0.20\\,\\text{mm}$。$n=5$ 得到 100.42 mm，班长认为“均值失控”。",
      steps: [
        "$|100.42-100|=0.42>0.20$，相对这条窄带，5 件平均确实在带外。",
        "依概率收敛说明：若工序真的停在 $\\mu=100$，加大 $n$ 后仍越界的概率会下降。",
        "先把件数加到 100 再判断。若 100 件平均仍然远离 100.00，例如偏差远大于 0.20，才更支持“$\\mu$ 已经变了”。",
      ],
      result: "误差带必须和样本量一起看。带外的一次小样本，不等于收敛失败，也不等于工序一定漂移。",
    },
    {
      title: "多组实验估计越界概率",
      field: "实验室比对",
      scenario: "实验室把同一枚均匀硬币的 10000 次抛掷重复做 200 组，统计 $|f_n-0.5|\\ge 0.02$ 的组数比例约为 0.04。",
      steps: [
        "这个比例是 $P(|f_n-p|\\ge 0.02)$ 的实验估计。",
        "与上界 $1/(4n\\varepsilon^2)=0.0625$ 比较：0.04 小于 0.0625，上界成立且偏松。",
        "若把每组次数再提高一个数量级，预计该比例继续下降，这就是依概率收敛的可观测版本。",
      ],
      result: "越界概率可以用重复实验的频率来近似，而且应当随着 $n$ 下降到 0。",
    },
  ],
  exercises: [
    {
      id: "e62-1",
      level: "basic",
      question: "按依概率收敛的定义，对任意固定的 $\\varepsilon>0$，$n\\to\\infty$ 时 $P(|\\bar X_n-\\mu|\\ge\\varepsilon)$ 的极限等于多少？",
      options: [
        { text: "0", note: "越界概率趋向 0，这就是定义，正确。" },
        { text: "1", note: "趋向 1 的是带内概率 $P(|\\bar X_n-\\mu|<\\varepsilon)$，不是越界概率。" },
        { text: "0.5", note: "0.5 是均匀硬币的 $p$，不是越界概率的极限。" },
      ],
      correctIndex: 0,
      explanation: "$\\bar X_n\\xrightarrow{P}\\mu$ 的定义就是：每一个固定的 $\\varepsilon>0$ 都满足 $P(|\\bar X_n-\\mu|\\ge\\varepsilon)\\to 0$。",
      verify: { expected: 0, display: "0" },
    },
    {
      id: "e62-2",
      level: "application",
      question: "抛均匀硬币 1000 次，正面频率为 0.518。它与理论概率 0.5 的绝对偏差 $|f_n-p|$ 是多少？",
      options: [
        { text: "0.018", note: "$|0.518-0.5|=0.018$，正确。" },
        { text: "0.518", note: "这是频率本身，还没有减去 0.5。" },
        { text: "0.180", note: "小数点位置错了。0.518 与 0.500 相差 0.018。" },
      ],
      correctIndex: 0,
      explanation: "$|0.518-0.5|=0.018$。因此这次结果落在 $\\varepsilon=0.02$ 的带内（$0.018<0.020$），也落在 $\\varepsilon=0.05$ 的带内。一次落在带内，还不等于极限已经取完；定义看的是越界概率是否趋向 0。",
      verify: { expected: 0.018, display: "0.018" },
    },
    {
      id: "e62-3",
      level: "comprehensive",
      question: "均匀硬币、$\\varepsilon=0.02$、$n=10000$ 时，越界概率的一个上界是 $1/(4n\\varepsilon^2)$。这个上界等于多少？",
      options: [
        { text: "0.0625", note: "$4\\times10000\\times0.0004=16$，$1/16=0.0625$，正确。" },
        { text: "0.625", note: "少除了一位。$1/16=0.0625$，不是 0.625。" },
        { text: "0.02", note: "0.02 是误差半宽 $\\varepsilon$，不是越界概率的上界。" },
      ],
      correctIndex: 0,
      explanation: "$\\varepsilon^2=0.0004$，$4n\\varepsilon^2=4\\times10000\\times0.0004=16$，上界 $1/16=0.0625$。上界随 $n$ 增大趋向 0，所以 $P(|f_n-0.5|\\ge 0.02)\\to 0$，频率依概率收敛到 0.5。",
      verify: { expected: 0.0625, display: "0.0625" },
    },
  ],
  summary: {
    concepts: [
      "$Y_n\\xrightarrow{P}c$ 表示：对每个 $\\varepsilon>0$，$P(|Y_n-c|\\ge\\varepsilon)\\to 0$。",
      "等价说法是落在误差带 $(c-\\varepsilon,\\,c+\\varepsilon)$ 内的概率趋向 1。",
      "频率逐渐稳定，就是 $f_n\\xrightarrow{P}p$；样本均值逐渐稳定，就是 $\\bar X_n\\xrightarrow{P}\\mu$。",
      "必须先固定 $\\varepsilon$，再让 $n\\to\\infty$。带子越窄，需要的 $n$ 通常越大。",
      "单条曲线可以回跳。定义约束的是越界概率，不是某一条折线的单调性。",
    ],
    formulas: [
      "P(|Y_n-c|\\ge\\varepsilon)\\to 0",
      "P(|Y_n-c|<\\varepsilon)\\to 1",
      "P(|f_n-p|\\ge\\varepsilon)\\le\\dfrac{p(1-p)}{n\\varepsilon^2}",
    ],
    conditions: [
      "$\\varepsilon>0$ 任意但在取极限之前固定。",
      "把大数定律写成依概率收敛时，需要上一课的独立同分布与期望存在。",
      "上界 $p(1-p)/(n\\varepsilon^2)$ 还要求方差有限；均匀硬币满足。",
    ],
    pitfalls: [
      "把“依概率收敛”理解成从某个 $n$ 起频率精确等于 $p$。",
      "看见一次回跳就认为定义失败。",
      "先看到偏差，再把 $\\varepsilon$ 定得比偏差更小，然后说没有收敛。",
      "把带内概率的极限 1 和越界概率的极限 0 写反。",
    ],
  },
  next: {
    title: "第 63 课：切比雪夫不等式",
    reason: "依概率收敛告诉我们越界概率会趋向 0，但没有给出具体数字。下一课用切比雪夫不等式，只靠均值和方差就把 $P(|X-\\mu|\\ge a)$ 限制在 $\\sigma^2/a^2$ 以内，并且解释上一课那个 $1/(4n\\varepsilon^2)$ 上界从哪里来。",
    questions: ["只知道 $\\mu$ 和 $\\sigma$，怎样估计偏离的概率？", "轴径 $\\mu=100$、$\\sigma=2$、$a=4$ 时上界是多少？", "为什么这个上界往往比正态分布算出的尾概率松？"],
  },
};
