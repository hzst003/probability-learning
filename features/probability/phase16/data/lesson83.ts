import type { Phase16LessonContent } from "../types";

export const lesson83: Phase16LessonContent = {
  id: 83,
  title: "方差分析",
  english: "One-way Analysis of Variance (ANOVA)",
  question: "方差分析：三种生产工艺如何比较？",
  intro: {
    scenario:
      "工厂准备选择一种新的生产工艺，三种工艺各试产 6 件产品，长度（mm）如下：A 工艺：100、101、99、102、100、101；B 工艺：103、104、102、105、103、104；C 工艺：98、99、97、100、98、99。",
    question: "三种工艺的平均长度真的不同吗？能否用一次统计检验同时比较三组？",
    thinking: [
      "三组样本均值分别是多少？差别看起来大吗？",
      "如果分别做 A–B、A–C、B–C 三次 t 检验，每次犯错的概率是 5%，三次中至少错一次的概率是多少？",
      "“三组均值的差别”应该和什么比，才能判断它是否超出随机波动？",
    ],
    reveal:
      "三组均值为 100.5、103.5、98.5 mm。方差分析把总差异拆成“组间差异”（工艺不同造成）和“组内差异”（同一工艺内部的随机波动）。组间均方 MSB = 38，组内均方 MSW = 1.1，$F=38/1.1=34.55$，远大于临界值 3.68，$P=2.4\\times10^{-6}$。一次检验就能得出结论：至少有一种工艺的平均长度不同。",
  },
  goals: [
    "说明为什么不能对多组数据反复做两两 t 检验。",
    "理解单因素方差分析的原假设“所有均值相等”和备择假设“至少一个不同”。",
    "会逐步计算 SSB、SSW、自由度、MSB、MSW、F 统计量和 P 值。",
    "知道 ANOVA 的使用条件，以及拒绝 $H_0$ 后需要做事后比较（如 Tukey HSD）。",
  ],
  knowledge: [
    {
      id: "k83-1",
      title: "为什么不反复做两两 t 检验？",
      paragraphs: [
        "每做一次 α = 0.05 的检验，即使没有任何真实差异，也有 5% 的机会“误报”。三组需要比较 3 对，如果近似看作独立，至少误报一次的概率约为 $1-0.95^3=14.3\\%$；6 组要比较 15 对，约为 $1-0.95^{15}=53.7\\%$。",
        "比较次数越多，“总能找到一对显著”的可能越大。单因素方差分析用一次 F 检验回答整体问题，把整体第一类错误率控制在 α。",
      ],
    },
    {
      id: "k83-2",
      title: "单因素方差分析的假设",
      paragraphs: [
        "因素：生产工艺；水平：A、B、C 三种。每种工艺对应一个总体，均值分别为 μ₁、μ₂、μ₃。",
        "原假设 $H_0:\\mu_1=\\mu_2=\\mu_3$（三种工艺平均长度相同）；备择假设 $H_1$：至少有一个总体均值不同。注意 $H_1$ 不是“三个都不同”。",
      ],
      terms: [
        { term: "组间差异", meaning: "各组均值围绕总均值的差异，反映工艺的影响（加上随机误差）" },
        { term: "组内差异", meaning: "同一组内数据围绕本组均值的差异，只反映随机波动" },
        { term: "总均值 x̿", meaning: "全部数据的平均值" },
        { term: "F 统计量", meaning: "组间均方 ÷ 组内均方" },
      ],
    },
    {
      id: "k83-3",
      title: "核心思想：组间差异 vs 组内波动",
      paragraphs: [
        "如果 $H_0$ 成立，各组均值的差别只来自随机波动，组间均方 MSB 和组内均方 MSW 都在估计同一个随机误差方差 σ²，F 应该接近 1。",
        "如果工艺确实不同，MSB 会额外包含工艺带来的差异，F 明显大于 1。F 越大，越难用随机波动解释。",
        "ANOVA 只回答“是否有差异”。拒绝 $H_0$ 后，要用事后比较（如 Tukey HSD）确定具体哪些组之间不同；Tukey HSD 会把整体第一类错误率控制在 α。",
      ],
      tip: { kind: "hint", text: "基本条件：观测独立；各组残差近似正态；各组方差大致相等（经验上最大标准差 / 最小标准差 ≤ 2）。方差明显不等时可改用 Welch ANOVA。" },
    },
  ],
  formulas: [
    {
      title: "平方和分解",
      latex: "\\underbrace{\\sum_{i}\\sum_{j}(x_{ij}-\\bar{\\bar x})^2}_{\\mathrm{SST}}=\\underbrace{\\sum_i n_i(\\bar x_i-\\bar{\\bar x})^2}_{\\mathrm{SSB}}+\\underbrace{\\sum_i\\sum_j(x_{ij}-\\bar x_i)^2}_{\\mathrm{SSW}}",
      symbols: [
        { symbol: "x_{ij}", meaning: "第 i 组第 j 个数据" },
        { symbol: "\\bar x_i,\\ n_i", meaning: "第 i 组的均值与样本数量" },
        { symbol: "\\bar{\\bar x}", meaning: "全部数据的总均值" },
        { symbol: "\\mathrm{SSB}", meaning: "组间平方和" },
        { symbol: "\\mathrm{SSW}", meaning: "组内平方和" },
      ],
      substitution: ["92.5=76+16.5"],
      explanation: "总差异被完整地分成两部分：工艺之间的差异 + 工艺内部的随机波动。",
    },
    {
      title: "均方与 F 统计量",
      latex: "\\mathrm{MSB}=\\dfrac{\\mathrm{SSB}}{k-1},\\qquad \\mathrm{MSW}=\\dfrac{\\mathrm{SSW}}{N-k},\\qquad F=\\dfrac{\\mathrm{MSB}}{\\mathrm{MSW}}",
      symbols: [
        { symbol: "k", meaning: "组数（本例 3）" },
        { symbol: "N", meaning: "所有样本总数量（本例 18）" },
        { symbol: "k-1", meaning: "组间自由度" },
        { symbol: "N-k", meaning: "组内自由度" },
      ],
      substitution: ["\\mathrm{MSB}=\\dfrac{76}{2}=38,\\quad \\mathrm{MSW}=\\dfrac{16.5}{15}=1.1,\\quad F=\\dfrac{38}{1.1}=34.55"],
      explanation: "平方和要除以自由度变成“均方”后才能比较，否则组数多、样本多的一方天然更大。",
    },
    {
      title: "P 值（F 检验只看右尾）",
      latex: "P=P\\big(F_{k-1,\\,N-k}\\ge F\\big)",
      symbols: [{ symbol: "F_{k-1,N-k}", meaning: "分子自由度 k − 1、分母自由度 N − k 的 F 分布" }],
      substitution: ["P=P(F_{2,15}\\ge34.55)=2.4\\times10^{-6},\\qquad F_{0.05}(2,15)=3.68"],
      explanation: "F 越大越反对 $H_0$，所以 P 值只取右尾面积。",
    },
  ],
  derivations: [
    {
      title: "数字案例：三种工艺的方差分析",
      intro: "A：100、101、99、102、100、101；B：103、104、102、105、103、104；C：98、99、97、100、98、99。$k=3$，每组 $n_i=6$，$N=18$，$\\alpha=0.05$。",
      steps: [
        { text: "第 1 步：各组均值：", tex: ["\\bar x_A=\\dfrac{603}{6}=100.5,\\quad \\bar x_B=\\dfrac{621}{6}=103.5,\\quad \\bar x_C=\\dfrac{591}{6}=98.5"] },
        { text: "第 2 步：总均值：", tex: ["\\bar{\\bar x}=\\dfrac{603+621+591}{18}=\\dfrac{1815}{18}=100.833"] },
        {
          text: "第 3 步：组间平方和（每组均值偏离总均值，乘以组内个数）：",
          tex: ["\\mathrm{SSB}=6(100.5-100.833)^2+6(103.5-100.833)^2+6(98.5-100.833)^2", "=0.667+42.667+32.667=76"],
        },
        {
          text: "第 4 步：组内平方和（A 组：偏差 −0.5、0.5、−1.5、1.5、−0.5、0.5）：",
          tex: ["\\mathrm{SS}_A=0.25+0.25+2.25+2.25+0.25+0.25=5.5", "\\mathrm{SSW}=5.5+5.5+5.5=16.5"],
        },
        { text: "第 5 步：自由度：", tex: ["k-1=2,\\qquad N-k=18-3=15"] },
        { text: "第 6 步：均方：", tex: ["\\mathrm{MSB}=76/2=38,\\qquad \\mathrm{MSW}=16.5/15=1.1"] },
        { text: "第 7 步：F 统计量：", tex: ["F=38/1.1=34.55"] },
        { text: "第 8 步：P 值与决策：", tex: ["P=P(F_{2,15}\\ge34.55)=2.4\\times10^{-6}\\le0.05\\ \\Rightarrow\\ \\text{拒绝 }H_0"] },
      ],
      conclusion: "现实语言：三种工艺的平均长度不全相同。组间差异占总差异的 $\\eta^2=76/92.5=82\\%$。但 ANOVA 还没有告诉我们具体是哪几种工艺不同，需要事后比较。",
    },
    {
      title: "进一步：Tukey HSD 事后比较",
      intro: "每组 6 个数据，$\\mathrm{MSW}=1.1$，学生化极差临界值 $q_{0.05}(3,15)=3.673$。",
      steps: [
        { text: "HSD 临界差：", tex: ["\\mathrm{HSD}=q\\sqrt{\\dfrac{\\mathrm{MSW}}{n}}=3.673\\times\\sqrt{\\dfrac{1.1}{6}}=1.57"] },
        { text: "比较各对均值差：", tex: ["|\\bar x_A-\\bar x_B|=3>1.57,\\quad |\\bar x_A-\\bar x_C|=2>1.57,\\quad |\\bar x_B-\\bar x_C|=5>1.57"] },
      ],
      conclusion: "三对之间都有显著差异：B 工艺最长，A 居中，C 最短。Tukey HSD 同时比较多对，但整体第一类错误率仍控制在 5%。",
    },
  ],
  data: {
    tables: [
      {
        title: "表 1：三种工艺的样本汇总",
        headers: ["工艺", "$n_i$", "均值 $\\bar x_i$", "标准差 $s_i$", "$n_i(\\bar x_i-\\bar{\\bar x})^2$", "组内 $\\sum(x-\\bar x_i)^2$"],
        rows: [
          ["A", "6", "100.5", "1.049", "0.667", "5.5"],
          ["B", "6", "103.5", "1.049", "42.667", "5.5"],
          ["C", "6", "98.5", "1.049", "32.667", "5.5"],
          ["合计", "18", "100.833", "", "SSB = 76", "SSW = 16.5"],
        ],
      },
      {
        title: "表 2：方差分析表",
        headers: ["差异来源", "平方和", "自由度", "均方", "$F$", "P 值"],
        rows: [
          ["组间（工艺）", "76", "2", "38", "34.55", "$2.4\\times10^{-6}$"],
          ["组内（随机）", "16.5", "15", "1.1", "", ""],
          ["总计", "92.5", "17", "", "", ""],
        ],
        highlightRows: [0],
      },
      {
        title: "表 3：两两比较次数与“至少误报一次”的概率（独立近似）",
        headers: ["组数 $k$", "比较对数", "$1-0.95^m$"],
        rows: [
          ["2", "1", "5.0%"],
          ["3", "3", "14.3%"],
          ["4", "6", "26.5%"],
          ["6", "15", "53.7%"],
        ],
      },
    ],
    observations: [
      "SST = SSB + SSW：总差异被拆成工艺之间与工艺内部两部分。",
      "F = 34.55 远大于 1：工艺间的差异远超过同一工艺内部的随机波动。",
      "组数越多，反复做两两 t 检验越容易“误报”，这正是需要 ANOVA 的原因。",
    ],
  },
  figures: [
    {
      id: "anova-f-curve",
      title: "F(2, 15) 分布与拒绝域",
      caption: "F 分布右偏、只取非负值。红色为 α = 0.05 的拒绝域（F ≥ 3.68）。教材数据 F = 34.55 远在拒绝域内。",
    },
    {
      id: "familywise-error",
      title: "反复两两 t 检验 vs 一次 ANOVA：整体误报率",
      caption: "所有组真实均值相同。粉色柱：做全部两两 t 检验，至少有一次“显著”的比例（模拟）；蓝色柱：一次 ANOVA 拒绝 H₀ 的比例（模拟），始终接近 5%；橙线为独立近似的理论值。两两检验并不独立，所以模拟值略低于橙线，但同样随组数快速上升。",
    },
  ],
  interactive: {
    id: "anovaLab",
    title: "三种生产工艺比较器",
    description:
      "三列分别是 A、B、C 工艺的产品长度，可以直接修改、添加或删除样本，也可以设置每组的均值、波动程度和样本数后随机生成。点击“开始方差分析”，系统计算每组样本数量和均值、总体均值、SSB、SSW、自由度、MSB、MSW、F 统计量和 P 值，画出三组散点图、组均值与总体均值参考线、组间 / 组内差异分解和 F 分布，检查 ANOVA 条件，并给出 Tukey HSD 事后比较。",
    steps: ["用教材数据点“开始方差分析”", "把三组均值都设为 100 并生成", "把 C 组波动 σ 调到 4", "给某一组添加 / 删除样本", "查看 Tukey HSD 结果"],
  },
  analysis: {
    observations: [
      "组均值相差越大，SSB 与 MSB 越大，F 越大。",
      "组内波动越大，MSW 越大，同样的组间差异会被“淹没”，F 变小。",
      "三组均值设为相同时，F 通常在 1 附近，P 值较大；约 5% 的情况会误判显著。",
      "ANOVA 显著后，Tukey HSD 指出具体是哪几对工艺不同。",
    ],
    cautions: [
      "ANOVA 拒绝 $H_0$ 只说明“至少一组不同”，不能直接说“三组都不同”。",
      "需要检查条件：观测独立、残差近似正态、各组方差大致相等。",
      "方差明显不等、且各组样本量不同时，普通 ANOVA 可能失真，可改用 Welch ANOVA。",
      "统计显著不代表工艺差异在生产上重要，应结合均值差大小和成本判断。",
    ],
  },
  exercises: [
    {
      id: "e83-1",
      level: "basic",
      question: "某次方差分析算得 MSB = 40，MSW = 8。F 统计量是多少？",
      options: [
        { text: "F = 0.2", note: "分子分母颠倒了。" },
        { text: "F = 5", note: "$F=\\mathrm{MSB}/\\mathrm{MSW}=40/8=5$，正确。" },
        { text: "F = 32", note: "F 是比值，不是差。" },
      ],
      correctIndex: 1,
      explanation: "$F=40/8=5$：组间均方是组内均方的 5 倍。",
      verify: { expected: 5, display: "F = 5" },
    },
    {
      id: "e83-2",
      level: "application",
      question: "比较 4 种工艺，共测量 31 件产品。组内自由度是多少？",
      options: [
        { text: "3", note: "这是组间自由度 k − 1。" },
        { text: "30", note: "这是总自由度 N − 1。" },
        { text: "27", note: "$N-k=31-4=27$，正确。" },
      ],
      correctIndex: 2,
      explanation: "组间自由度 k − 1 = 3，组内自由度 N − k = 27，二者之和 = N − 1 = 30。",
      verify: { expected: 27, display: "27" },
    },
    {
      id: "e83-3",
      level: "comprehensive",
      question: "有 4 种工艺，某人对所有 6 对分别做 α = 0.05 的 t 检验。按独立近似，至少误报一次的概率约是多少？应怎样改进？",
      options: [
        { text: "0.05，不需要改进", note: "每次 5%，多次检验会累积。" },
        { text: "0.265，应先做一次 ANOVA，显著后再用 Tukey HSD", note: "$1-0.95^6=0.265$，正确。" },
        { text: "0.30，把 α 改为 0.1 即可", note: "α 变大误报更多。" },
      ],
      correctIndex: 1,
      explanation: "$1-0.95^6=0.265$。先用一次 ANOVA 控制整体错误率，拒绝 $H_0$ 后再用 Tukey HSD 等方法做事后比较。",
      verify: { expected: 0.265, display: "0.265" },
    },
  ],
  summary: {
    concepts: [
      "ANOVA 用一次 F 检验比较三组及以上的均值。",
      "总差异 = 组间差异（工艺影响）+ 组内差异（随机波动）。",
      "F = 组间均方 ÷ 组内均方，H₀ 成立时 F 接近 1。",
      "拒绝 H₀ 后用 Tukey HSD 等事后比较找出具体差异。",
    ],
    formulas: [
      "\\mathrm{SST}=\\mathrm{SSB}+\\mathrm{SSW}",
      "\\mathrm{MSB}=\\mathrm{SSB}/(k-1),\\ \\mathrm{MSW}=\\mathrm{SSW}/(N-k)",
      "F=\\mathrm{MSB}/\\mathrm{MSW},\\ P=P(F_{k-1,N-k}\\ge F)",
    ],
    conditions: ["观测相互独立", "各组残差近似正态", "各组方差大致相等"],
    pitfalls: ["反复做两两 t 检验", "把“至少一组不同”说成“全部不同”", "忽略方差齐性条件"],
  },
  next: {
    title: "第 84 课：卡方检验",
    reason: "到目前为止比较的都是数值型数据的均值。如果数据是“缺陷类型”这样的分类计数，就需要卡方检验来判断两个分类变量是否有关联。",
    questions: ["什么是列联表？", "期望频数怎么算？", "期望频数太小时怎么办？"],
  },
};
