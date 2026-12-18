import type { Phase13LessonContent } from "../types";

export const lesson67: Phase13LessonContent = {
  id: 67,
  title: "样本量与分布形状",
  english: "Sample Size and Distribution Shape",
  question: "10 件与 1000 件的平均，精度差多少？",
  intro: {
    scenario:
      "轴径工序稳定在 $\\mu=100\\,\\text{mm}$、$\\sigma=2\\,\\text{mm}$。车间可以在班次初抽 $n=10$ 件快速试算，也可以在换型后抽 $n=1000$ 件做摸底。两种方案的样本均值都记作 $\\bar X$，期望都是 100，但“平均还会晃多大”完全不同。工艺员要把样本量写进 SOP：不是件数越多越好，而是根据可接受的标准误 $\\mathrm{SE}=\\sigma/\\sqrt n$ 选 $n$。",
    question:
      "$n=10,30,100,500,1000$ 时标准误各是多少？若要求 $|\\bar X-\\mu|$ 的典型尺度不超过 0.1 mm，至少要多大 $n$？",
    thinking: [
      "件数翻 10 倍，标准误是除以 10 还是除以 $\\sqrt{10}$？",
      "直方图变窄与变“更像钟形”是一回事吗？",
      "10 件与 1000 件，哪一个更适合用 CLT 查概率？",
    ],
    reveal:
      "$\\mathrm{SE}=\\sigma/\\sqrt n$。$\\sigma=2$ 时：$n=10\\to 0.632$，$30\\to 0.365$，$100\\to 0.200$，$500\\to 0.089$，$1000\\to 0.063$ mm。件数增到 100 倍（10→1000），SE 只缩小 $1/\\sqrt{100}=1/10$。目标 $\\mathrm{SE}\\le 0.1$ 需要 $n=(2/0.1)^2=400$ 件；1000 件时 SE 约 0.063，比 0.1 更严。样本量同时让直方图变窄（SE）并更接近钟形（CLT）。",
  },
  analysis: {
    problems: [
      "如何从目标精度反推 $n$？",
      "不同 $n$ 下抽样分布的宽度如何比较？",
      "为什么 1000 件的直方图看起来更“光滑”？",
    ],
    reasons: [
      "$n=(\\sigma/\\mathrm{SE})^2$ 由第 65 课标准误公式反解。",
      "宽度一律用 $\\sigma/\\sqrt n$；$n=500$ 的 SE 约为 $n=10$ 的 $1/\\sqrt{50}\\approx 0.14$。",
      "变窄减少噪声；$n$ 大时 CLT 让形状更接近正态，柱形图在更多重复试验下也显得更平滑。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：五种样本量下的标准误（$\\mu=100$，$\\sigma=2$）",
        headers: ["$n$", "$\\sqrt n$", "$\\mathrm{SE}=2/\\sqrt n$（mm）", "$\\mathrm{Var}(\\bar X)=4/n$"],
        rows: [
          ["10", "3.162", "0.632", "0.400"],
          ["30", "5.477", "0.365", "0.133"],
          ["100", "10.000", "0.200", "0.040"],
          ["500", "22.361", "0.089", "0.008"],
          ["1000", "31.623", "0.063", "0.004"],
        ],
        highlightRows: [0, 4],
        note: "10→1000，$n$ 乘 100，SE 乘 $1/10$。若预算只允许 10 件，平均仍可能偏 0.6 mm 量级。",
      },
      {
        title: "表 2：同一班次五次抽样（真实 $\\mu=100$）",
        headers: ["$n$", "第 1 次 $\\bar x$", "第 2 次", "第 3 次", "最大偏差"],
        rows: [
          ["10", "100.58", "99.41", "100.22", "0.58"],
          ["100", "100.18", "99.92", "100.06", "0.18"],
          ["1000", "100.04", "99.97", "100.01", "0.04"],
        ],
        highlightRows: [0, 2],
        note: "模拟路径示例：小 $n$ 偏差大；$n=1000$ 时三次平均都贴在 100 附近，与 SE≈0.063 一致。",
      },
      {
        title: "表 3：用 $\\pm 2\\,\\mathrm{SE}$ 作大致控制带",
        headers: ["$n$", "$\\mathrm{SE}$", "$\\mu-2\\,\\mathrm{SE}$", "$\\mu+2\\,\\mathrm{SE}$", "带宽"],
        rows: [
          ["10", "0.632", "98.74", "101.26", "2.53"],
          ["100", "0.200", "99.60", "100.40", "0.80"],
          ["1000", "0.063", "99.87", "100.13", "0.25"],
        ],
        highlightRows: [2],
        note: "CLT 近似正态时，约 95% 的 $\\bar X$ 落在 $\\mu\\pm 2\\,\\mathrm{SE}$。$n$ 越大带越窄。",
      },
      {
        title: "表 4：反解样本量（$\\sigma=2$ mm）",
        headers: ["目标 $\\mathrm{SE}$（mm）", "公式 $n=(2/\\mathrm{SE})^2$", "所需 $n$"],
        rows: [
          ["0.632", "$(2/0.632)^2$", "10"],
          ["0.200", "$(2/0.2)^2$", "100"],
          ["0.100", "$(2/0.1)^2$", "400"],
          ["0.063", "$(2/0.063)^2$", "约 1010"],
        ],
        highlightRows: [2],
        note: "要求 SE≤0.1 mm 要 400 件；1000 件约达到 0.063 mm，优于目标。",
      },
    ],
    observations: [
      "SE 与 $\\sqrt n$ 成反比，不是与 $n$ 成反比。",
      "$n=10$ 与 $n=1000$ 的 SE 比约为 $\\sqrt{100}=10$ 倍。",
      "直方图变窄由 SE 决定；变钟形由 CLT + 大 $n$ 共同完成。",
      "生产节拍紧时，要在 10 件快检与 400 件精度之间权衡。",
    ],
  },
  knowledge: [
    {
      id: "k67-1",
      title: "样本量的两个效应",
      paragraphs: [
        "效应一：标准误 $\\mathrm{SE}=\\sigma/\\sqrt n$ 变小，抽样分布变窄。",
        "效应二：$n$ 增大使 CLT 近似更好，直方图更接近对称钟形。",
      ],
    },
    {
      id: "k67-2",
      title: "五档 $n$ 的工程含义",
      paragraphs: [
        "$n=10$：快检，SE≈0.63 mm，只能粗判漂移。",
        "$n=30$：CLT 常用起点，SE≈0.37 mm。",
        "$n=100$：日常审计，SE=0.2 mm。",
        "$n=500,1000$：换型验证或客户审核，SE 进到 0.09–0.06 mm。",
      ],
    },
    {
      id: "k67-3",
      title: "反解 $n$",
      paragraphs: [
        "由 $\\mathrm{SE}=\\sigma/\\sqrt n$ 得 $n=(\\sigma/\\mathrm{SE})^2$。",
        "$\\sigma=2$、目标 0.1 mm 时 $n=400$。",
      ],
    },
    {
      id: "k67-4",
      title: "比较不同 $n$ 的倍数",
      paragraphs: [
        "从 $n_1$ 到 $n_2$，SE 比值为 $\\sqrt{n_1/n_2}$。",
        "10→1000：$\\mathrm{SE}$ 缩小 $\\sqrt{10/1000}=1/\\sqrt{100}=0.1$。",
      ],
    },
    {
      id: "k67-5",
      title: "直方图“平滑”不等于方差变小",
      paragraphs: [
        "平滑还取决于重复试验次数和分组；本课用同一重复次数对比不同 $n$ 的 $\\bar X$ 分布。",
        "核心仍是 $\\sigma/\\sqrt n$。",
      ],
      tip: {
        kind: "warn",
        text: "不要把“画了更多柱”当成精度提高；件数 $n$ 才是真参数。",
      },
    },
    {
      id: "k67-6",
      title: "与规格的关系",
      paragraphs: [
        "若客户要求 $|\\bar X-100|\\le 0.2$ mm 高概率成立，需要 SE 足够小，使 $2\\,\\mathrm{SE}$ 或 $3\\,\\mathrm{SE}$ 落在 0.2 以内。",
        "这直接换算成最小 $n$。",
      ],
    },
  ],
  derivations: [
    {
      title: "$n=1000$ 的标准误",
      steps: [
        { text: "公式：", tex: ["\\mathrm{SE}=\\dfrac{\\sigma}{\\sqrt{n}}"] },
        { text: "代入 $\\sigma=2$，$n=1000$：", tex: ["\\mathrm{SE}=\\dfrac{2}{\\sqrt{1000}}\\approx 0.0632"] },
      ],
      conclusion: "1000 件平均的典型波动约 0.06 mm，是 10 件时的约 1/10。",
    },
    {
      title: "10 件与 1000 件的 SE 倍数",
      steps: [
        { text: "比值：", tex: ["\\dfrac{\\mathrm{SE}_{10}}{\\mathrm{SE}_{1000}}=\\dfrac{2/\\sqrt{10}}{2/\\sqrt{1000}}=\\sqrt{\\dfrac{1000}{10}}=10"] },
      ],
      conclusion: "样本量 ×100，标准误 ÷10。",
    },
    {
      title: "目标 $\\mathrm{SE}=0.1$ 的 $n$",
      steps: [
        { text: "反解：", tex: ["n=\\left(\\dfrac{\\sigma}{\\mathrm{SE}}\\right)^2=\\left(\\dfrac{2}{0.1}\\right)^2=400"] },
        { text: "核对：", tex: ["\\dfrac{2}{\\sqrt{400}}=0.1"] },
      ],
      conclusion: "精度要求 0.1 mm 时至少要测 400 件（在 $\\sigma=2$ 已知时）。",
    },
  ],
  formulas: [
    {
      title: "标准误",
      latex: "\\mathrm{SE}(\\bar X)=\\dfrac{\\sigma}{\\sqrt{n}}",
      symbols: [
        { symbol: "n", meaning: "本课对比 10,30,100,500,1000" },
      ],
      substitution: ["n=10\\Rightarrow 0.632", "n=1000\\Rightarrow 0.063"],
      explanation: "所有比较都先算 SE，再谈直方图。",
    },
    {
      title: "样本量设计",
      latex: "n=\\left(\\dfrac{\\sigma}{\\mathrm{SE}_{\\text{目标}}}\\right)^2",
      symbols: [
        { symbol: "\\mathrm{SE}_{\\text{目标}}", meaning: "允许的平均波动上限" },
      ],
      substitution: ["(2/0.1)^2=400"],
      explanation: "SE 减半，$n$ 变为 4 倍。",
    },
    {
      title: "控制带（近似）",
      latex: "P\\bigl(|\\bar X-\\mu|\\le 2\\,\\mathrm{SE}\\bigr)\\approx 0.95",
      symbols: [],
      substitution: ["n=100", "\\mathrm{SE}=0.2", "\\mu\\pm 2\\mathrm{SE}=[99.6,100.4]"],
      explanation: "CLT + 正态近似下的快捷口径，用于选 $n$。",
    },
  ],
  figures: [
    {
      id: "n-vs-se",
      title: "样本量与标准误曲线",
      caption:
        "横轴 $n$，纵轴 $\\mathrm{SE}=2/\\sqrt n$。曲线经过 (10, 0.632)、(100, 0.2)、(1000, 0.063)。$\sqrt n$ 法则体现为双对数图上的直线斜率 $-1/2$。",
    },
    {
      id: "four-n-compare",
      title: "四档样本量的抽样分布对比",
      caption:
        "同一总体，分别取 $n=10,30,100,1000$ 重复抽样画 $\\bar X$ 直方图（叠在同一坐标轴）。中心都在 100，宽度按 SE 逐级变窄，最大档最接近标准钟形。",
    },
  ],
  interactive: {
    id: "sampleSizeLab",
    title: "互动实验：拖动样本量",
    description:
      "固定 $\\mu=100$、$\\sigma=2$，在滑块上选 $n\\in\\{10,30,100,500,1000\\}$。观察理论 SE、$\\mu\\pm 2\\,\\mathrm{SE}$ 控制带，并重复抽样累积 $\\bar X$ 直方图。对比 $n=10$ 与 $n=1000$ 的宽度与钟形程度；输入目标 SE 自动算出所需 $n$。",
  },
  cases: [
    {
      title: "班次初检只抽 10 件",
      field: "生产排程",
      scenario: "开机 10 件，$\\bar x=100.58$ mm。",
      steps: [
        "SE≈0.632，偏差 0.58 不到 1 个 SE。",
        "不能据此刻板改 $\\mu$；若需 SE=0.2 应继续抽到 100 件。",
      ],
      result: "10 件用于 alarm，不用于最终放行计算。",
    },
    {
      title: "客户审核要 1000 件",
      field: "质量协议",
      scenario: "合同要求证明批均误差尺度 ≤0.1 mm。",
      steps: [
        "理论需要 $n=400$；1000 件 SE≈0.063 更严。",
        "提交 $\\bar x$ 与 SE，附 CLT 控制带说明。",
      ],
      result: "样本量是合同里的数字，不是拍脑袋。",
    },
    {
      title: "从 100 增到 400 的收益",
      field: "成本权衡",
      scenario: "现测 100 件 SE=0.2，想降到 0.1。",
      steps: [
        "件数需 4 倍：400 件。",
        "测量成本线性增，精度按 $\\sqrt n$ 增。",
      ],
      result: "边际上再准一倍，件数常要 ×4。",
    },
  ],
  exercises: [
    {
      id: "e67-1",
      level: "basic",
      question: "$\\sigma=2$，$n=100$。$\\mathrm{SE}$（mm）等于多少？",
      options: [
        { text: "0.2", note: "$2/10=0.2$，正确。" },
        { text: "0.02", note: "误用 $\\sigma/n$。" },
        { text: "0.632", note: "这是 $n=10$。" },
      ],
      correctIndex: 0,
      explanation: "$\\mathrm{SE}=2/\\sqrt{100}=0.2$ mm。",
      verify: { expected: 0.2, display: "0.2" },
    },
    {
      id: "e67-2",
      level: "application",
      question: "$n=10$ 与 $n=1000$ 的 SE 之比 $\\mathrm{SE}_{10}/\\mathrm{SE}_{1000}$ 约为多少？",
      options: [
        { text: "10", note: "$\\sqrt{1000/10}=10$，正确。" },
        { text: "100", note: "这是 $n$ 之比，不是 SE。" },
        { text: "3.16", note: "这是 $\\sqrt{10}$。" },
      ],
      correctIndex: 0,
      explanation: "SE 与 $1/\\sqrt n$ 成正比，故比值为 $\\sqrt{1000/10}=10$。",
      verify: { expected: 10, display: "10" },
    },
    {
      id: "e67-3",
      level: "comprehensive",
      question: "$\\sigma=2$，要求 $\\mathrm{SE}\\le 0.1$ mm，至少多少件？",
      options: [
        { text: "400", note: "$(2/0.1)^2=400$，正确。" },
        { text: "200", note: "只把 100 翻倍不够。" },
        { text: "40", note: "$(2/0.1)/\\sqrt{?}$ 混淆。" },
      ],
      correctIndex: 0,
      explanation: "$n=(\\sigma/\\mathrm{SE})^2=400$。",
      verify: { expected: 400, display: "400" },
    },
  ],
  summary: {
    concepts: [
      "SE=$\\sigma/\\sqrt n$ 描述 $\\bar X$ 的宽度。",
      "$n=10,30,100,500,1000$ 形成由粗到精的阶梯。",
      "目标精度反解 $n=(\\sigma/\\mathrm{SE})^2$。",
      "大 $n$ 同时利于 CLT 钟形与窄带。",
    ],
    formulas: [
      "\\mathrm{SE}=\\dfrac{\\sigma}{\\sqrt{n}}",
      "n=\\left(\\dfrac{\\sigma}{\\mathrm{SE}}\\right)^2",
    ],
    conditions: ["IID，$\\sigma$ 已知或可靠估计", "用 CLT 区间时 $n$ 足够大"],
    pitfalls: [
      "以为件数翻 10 倍 SE 也除以 10（应除以 $\\sqrt{10}$）。",
      "用 10 件结果做精确正态尾概率。",
    ],
  },
  next: {
    title: "第 68 课：正态近似二项分布",
    reason: "连续尺寸学了 CLT；离散合格件数 $X\\sim B(n,p)$ 在大 $n$ 时也可近似正态，下一课用批次合格率 $p=0.95$、$n=1000$ 计算。",
    questions: ["二项何时用正态？", "连续性修正怎么减 0.5？", "$P(X\\le k)$ 精确与近似差多少？"],
  },
};