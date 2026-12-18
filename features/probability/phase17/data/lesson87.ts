import type { Phase17LessonContent } from "../types";

export const lesson87: Phase17LessonContent = {
  id: 87,
  title: "最小二乘法",
  english: "Method of Least Squares",
  question: "最小二乘法：如何找到最佳拟合直线？",
  intro: {
    scenario:
      "在第 86 课中，我们已经看到一条拟合直线 $\\hat y=91.929+12.738x$。但是：这条直线是怎么计算出来的？为什么不是另一条直线？先看一个只有 3 个点的简单例子：(1, 3)、(2, 5)、(3, 8)。甲同学画了 $\\hat y=1+2x$，乙同学画了 $\\hat y=2.5x$。",
    question: "两条直线都“看起来差不多”。如何确定哪条直线最好？有没有一条比它们都好的直线？",
    thinking: [
      "每个点到直线有一段竖直距离，怎样把这些距离合成“一个分数”？",
      "如果直接把误差相加，正负会不会互相抵消？",
      "“最好”的直线应当让什么量最小？",
    ],
    reveal:
      "甲的直线 SSE = 1，乙的直线 SSE = 0.5。最小二乘法找到的直线是 $\\hat y=0.333+2.5x$，SSE = 1/6 ≈ 0.167，比任何其他直线都小。它由公式 $b_1=S_{xy}/S_{xx}=5/2=2.5$，$b_0=\\bar y-b_1\\bar x=16/3-5=1/3$ 直接算出。",
  },
  goals: [
    "理解残差 $e_i=y_i-\\hat y_i$ 是实际值与预测值之间的竖直距离。",
    "说清楚为什么要把残差平方后再相加（残差平方和 SSE）。",
    "能从实际数据出发，按 10 个步骤完整算出最小二乘直线和 SSE。",
    "理解并能验证：最小二乘直线的 SSE 不大于任何其他直线的 SSE。",
  ],
  knowledge: [
    {
      id: "k87-1",
      title: "残差：点到直线的竖直距离",
      paragraphs: [
        "对任意一条候选直线 $\\hat y=b_0+b_1x$，第 i 个点的预测值是 $\\hat y_i=b_0+b_1x_i$。",
        "残差 $e_i=y_i-\\hat y_i$：$y_i$ 是实际值，$\\hat y_i$ 是预测值，$e_i$ 是预测误差。点在直线上方时 $e_i>0$，下方时 $e_i<0$。",
        "注意：残差量的是竖直距离，而不是点到直线的垂线距离。因为我们关心的是“用 x 预测 y 时 y 差了多少”。",
      ],
    },
    {
      id: "k87-2",
      title: "为什么要平方？",
      paragraphs: [
        "有的误差是正数，有的误差是负数。直接相加会互相抵消：任何一条穿过 $(\\bar x,\\bar y)$ 的直线，残差之和都等于 0，哪怕它歪得很厉害。",
        "因此将误差平方：平方后都是非负数，不会抵消；而且大误差被放大（误差 2 的平方是 4，误差 4 的平方是 16），模型会尽量避免出现很大的误差。",
        "残差平方和 $\\mathrm{SSE}=\\sum(y_i-\\hat y_i)^2$。最小二乘法的目标：找到 $b_0$ 和 $b_1$，使 SSE 最小。",
      ],
      tip: { kind: "hint", text: "也可以用绝对值之和 $\\sum|e_i|$（最小一乘法），它对异常值更稳健，但没有简单的公式解。平方让 SSE 成为光滑的二次函数，可以用求导直接得到公式。" },
    },
    {
      id: "k87-3",
      title: "SSE 是一个“碗”",
      paragraphs: [
        "把 $b_0$、$b_1$ 看作未知数，SSE 是它们的二次函数，图像像一个开口向上的碗。碗底只有一个，就是最小二乘解。",
        "在碗底，沿任何方向移动（改变斜率或截距），SSE 都会增大。所以对 $b_0$、$b_1$ 求偏导并令其为 0，就能找到碗底。",
        "最小二乘直线的两个重要性质：残差之和为 0；直线一定经过点 $(\\bar x,\\bar y)$。",
      ],
    },
  ],
  formulas: [
    {
      title: "残差与残差平方和",
      latex: "e_i=y_i-\\hat y_i,\\qquad \\mathrm{SSE}(b_0,b_1)=\\sum_{i=1}^n\\big(y_i-b_0-b_1x_i\\big)^2",
      symbols: [
        { symbol: "y_i", meaning: "实际值" },
        { symbol: "\\hat y_i", meaning: "预测值" },
        { symbol: "e_i", meaning: "预测误差（残差）" },
        { symbol: "\\mathrm{SSE}", meaning: "残差平方和，依赖于所选的 b₀、b₁" },
      ],
      substitution: ["\\hat y=1+2x:\\quad \\mathrm{SSE}=0^2+0^2+1^2=1", "\\hat y=2.5x:\\quad \\mathrm{SSE}=0.5^2+0^2+0.5^2=0.5"],
      explanation: "SSE 越小，直线整体上越贴近数据。",
    },
    {
      title: "最小二乘估计",
      latex: "b_1=\\dfrac{\\sum(x_i-\\bar x)(y_i-\\bar y)}{\\sum(x_i-\\bar x)^2},\\qquad b_0=\\bar y-b_1\\bar x",
      symbols: [
        { symbol: "x_i-\\bar x", meaning: "x 与平均值的差" },
        { symbol: "y_i-\\bar y", meaning: "y 与平均值的差" },
        { symbol: "\\sum(x_i-\\bar x)(y_i-\\bar y)", meaning: "交叉乘积之和 $S_{xy}$" },
        { symbol: "\\sum(x_i-\\bar x)^2", meaning: "平方差之和 $S_{xx}$" },
      ],
      substitution: ["b_1=\\dfrac{5}{2}=2.5,\\qquad b_0=\\dfrac{16}{3}-2.5\\times2=\\dfrac13\\approx0.333"],
      explanation: "这是让 SSE 最小的唯一一组 $(b_0,b_1)$（只要 x 不全相同）。",
    },
    {
      title: "任何直线的 SSE 分解（为什么最小二乘一定最小）",
      latex: "\\mathrm{SSE}(b_0,b_1)=\\mathrm{SSE}_{\\min}+n\\big(\\bar y-b_0-b_1\\bar x\\big)^2+S_{xx}\\big(b_1-\\hat b_1\\big)^2",
      symbols: [
        { symbol: "\\mathrm{SSE}_{\\min}", meaning: "最小二乘直线的 SSE，$=S_{yy}-S_{xy}^2/S_{xx}$" },
        { symbol: "\\hat b_1", meaning: "最小二乘斜率" },
      ],
      substitution: ["\\hat y=1+2x:\\quad 1=\\dfrac16+3\\times\\Big(\\dfrac13\\Big)^2+2\\times(2-2.5)^2=\\dfrac16+\\dfrac13+\\dfrac12"],
      explanation: "后两项都是平方，一定 ≥ 0，所以任何直线的 SSE 都不小于 $\\mathrm{SSE}_{\\min}$；只有当两项都为 0（即就是最小二乘直线）时才相等。",
    },
  ],
  derivations: [
    {
      title: "从实际数据开始：十个步骤算出最佳拟合直线",
      intro: "数据：(1, 3)、(2, 5)、(3, 8)，n = 3。",
      steps: [
        { text: "第一步：求 x 平均值：", tex: ["\\bar x=\\dfrac{1+2+3}{3}=2"] },
        { text: "第二步：求 y 平均值：", tex: ["\\bar y=\\dfrac{3+5+8}{3}=\\dfrac{16}{3}\\approx5.3333"] },
        { text: "第三步：计算每个 x 与平均值的差：", tex: ["x_i-\\bar x:\\quad 1-2=-1,\\quad 2-2=0,\\quad 3-2=1"] },
        { text: "第四步：计算每个 y 与平均值的差：", tex: ["y_i-\\bar y:\\quad 3-\\tfrac{16}{3}=-\\tfrac73,\\quad 5-\\tfrac{16}{3}=-\\tfrac13,\\quad 8-\\tfrac{16}{3}=\\tfrac83"] },
        { text: "第五步：计算交叉乘积并求和：", tex: ["S_{xy}=(-1)\\Big(-\\tfrac73\\Big)+0\\times\\Big(-\\tfrac13\\Big)+1\\times\\tfrac83=\\tfrac73+0+\\tfrac83=5"] },
        { text: "第六步：计算平方差并求和：", tex: ["S_{xx}=(-1)^2+0^2+1^2=2"] },
        { text: "第七步：求出斜率：", tex: ["b_1=\\dfrac{S_{xy}}{S_{xx}}=\\dfrac52=2.5"] },
        { text: "第八步：求出截距：", tex: ["b_0=\\bar y-b_1\\bar x=\\dfrac{16}{3}-2.5\\times2=\\dfrac13\\approx0.3333"] },
        { text: "第九步：写出最佳拟合直线：", tex: ["\\hat y=0.3333+2.5x"] },
        {
          text: "第十步：计算残差平方和：",
          tex: [
            "\\hat y_1=2.8333,\\ \\hat y_2=5.3333,\\ \\hat y_3=7.8333",
            "e_1=0.1667,\\ e_2=-0.3333,\\ e_3=0.1667",
            "\\mathrm{SSE}=0.1667^2+(-0.3333)^2+0.1667^2=\\dfrac1{36}+\\dfrac19+\\dfrac1{36}=\\dfrac16\\approx0.1667",
          ],
        },
      ],
      conclusion: "最小二乘直线 $\\hat y=0.333+2.5x$ 的 SSE = 0.167，小于甲的 1 和乙的 0.5。",
    },
    {
      title: "公式从哪里来：对 SSE 求偏导",
      steps: [
        { text: "第 1 步：对截距求偏导并令其为 0：", tex: ["\\dfrac{\\partial\\,\\mathrm{SSE}}{\\partial b_0}=-2\\sum(y_i-b_0-b_1x_i)=0\\ \\Rightarrow\\ \\sum e_i=0\\ \\Rightarrow\\ b_0=\\bar y-b_1\\bar x"] },
        { text: "第 2 步：把 $b_0$ 代回，SSE 只剩斜率一个未知数：", tex: ["\\mathrm{SSE}(b_1)=\\sum\\big[(y_i-\\bar y)-b_1(x_i-\\bar x)\\big]^2=S_{yy}-2b_1S_{xy}+b_1^2S_{xx}"] },
        { text: "第 3 步：这是开口向上的抛物线（$S_{xx}>0$），顶点处取最小：", tex: ["\\dfrac{d\\,\\mathrm{SSE}}{db_1}=-2S_{xy}+2b_1S_{xx}=0\\ \\Rightarrow\\ b_1=\\dfrac{S_{xy}}{S_{xx}}"] },
        { text: "第 4 步：最小值：", tex: ["\\mathrm{SSE}_{\\min}=S_{yy}-\\dfrac{S_{xy}^2}{S_{xx}}=\\dfrac{38}{3}-\\dfrac{25}{2}=\\dfrac16"] },
      ],
      conclusion: "斜率公式不是凭空规定的，而是“让 SSE 最小”这一目标的必然结果。",
    },
  ],
  data: {
    tables: [
      {
        title: "表 1：最小二乘计算表（数据 (1,3)、(2,5)、(3,8)）",
        headers: ["$x$", "$y$", "$x-\\bar x$", "$y-\\bar y$", "交叉乘积", "平方差", "$\\hat y$", "$e$", "$e^2$"],
        rows: [
          ["1", "3", "−1", "−2.3333", "2.3333", "1", "2.8333", "0.1667", "0.0278"],
          ["2", "5", "0", "−0.3333", "0", "0", "5.3333", "−0.3333", "0.1111"],
          ["3", "8", "1", "2.6667", "2.6667", "1", "7.8333", "0.1667", "0.0278"],
          ["合计", "16", "0", "0", "5", "2", "16", "0", "0.1667"],
        ],
        highlightRows: [3],
      },
      {
        title: "表 2：三条候选直线比较",
        headers: ["直线", "残差 $e_1,e_2,e_3$", "$\\sum e_i$", "$\\sum|e_i|$", "SSE"],
        rows: [
          ["$\\hat y=1+2x$", "0, 0, 1", "1", "1", "1"],
          ["$\\hat y=2.5x$", "0.5, 0, 0.5", "1", "1", "0.5"],
          ["$\\hat y=0.333+2.5x$（最小二乘）", "0.167, −0.333, 0.167", "0", "0.667", "0.167"],
        ],
        highlightRows: [2],
      },
    ],
    observations: [
      "最小二乘直线的残差之和恰好为 0，SSE 最小。",
      "甲的直线穿过了两个点（残差为 0），但 SSE 反而最大：经过尽量多的点 ≠ 拟合最好。",
      "用 SSE 分解验证：甲的直线 $1=\\tfrac16+\\tfrac13+\\tfrac12$，多出来的 $\\tfrac13$ 来自截距偏差，$\\tfrac12$ 来自斜率偏差。",
    ],
  },
  figures: [
    {
      id: "sse-heatmap",
      title: "所有候选直线的 SSE 地形图",
      caption: "横轴截距、纵轴斜率，颜色越深 SSE 越小。程序对 48 × 48 = 2304 条直线逐一计算 SSE；绿色点（最小二乘解）位于“碗底”。",
    },
    {
      id: "why-square",
      title: "为什么要平方：只看残差之和会选不出最好的直线",
      caption: "所有直线都穿过 $(\\bar x,\\bar y)=(2,\\ 5.33)$，斜率从 0.5 变到 4.5。残差之和始终为 0（灰线），无法区分好坏；SSE（蓝线）在 $b_1=2.5$ 处取得唯一最小值。",
    },
  ],
  interactive: {
    id: "leastSquaresLab",
    title: "最佳拟合直线实验室",
    description:
      "可拖动的散点图：可以添加、拖动、删除数据点。模式 A：用滑块（或精确输入）手动调整斜率和截距，观察每个点的垂直残差线、残差平方正方形和 SSE 如何变化；两张抛物线图显示 SSE 随斜率、截距的变化。模式 B：点击「自动拟合」，计算使 SSE 最小的回归直线。面板同时显示手动 SSE、自动 SSE、最终斜率、截距和 R²，并可以随机尝试 2000 条候选直线，亲眼确认没有任何一条能打败最小二乘。",
    steps: ["手动把 SSE 调到尽量小", "点击「自动拟合」比较 SSE", "打开「对照最小二乘线」再拖动滑块", "随机尝试 2000 条直线", "拖动一个点，观察十个计算步骤更新"],
  },
  analysis: {
    observations: [
      "手动调整时，SSE 只能接近、不能低于自动拟合的 SSE。",
      "固定截距调斜率（或反过来），SSE 的变化是一条抛物线，橙点在抛物线上滑动。",
      "大残差对应大正方形：一个远离直线的点会显著“拉动”最小二乘直线。",
      "随机尝试的 2000 条直线中，最好的 SSE 也总是 ≥ 最小二乘 SSE。",
    ],
    cautions: [
      "最小二乘只保证在“竖直残差平方和”标准下最好；换一个标准（例如绝对值之和）最佳直线可能不同。",
      "平方会放大大误差，所以最小二乘对异常值敏感。",
      "所有 x 都相同时 $S_{xx}=0$，斜率无法确定。",
      "SSE 最小不代表直线模型正确：如果真实关系是曲线，最小二乘直线只是“最不坏”的直线。",
    ],
  },
  exercises: [
    {
      id: "e87-1",
      level: "basic",
      question: "数据 (1, 2)、(2, 4)、(3, 5)。已知 $\\bar x=2$、$S_{xy}=3$、$S_{xx}=2$，最小二乘斜率 $b_1$ 是多少？",
      options: [
        { text: "b₁ = 1.5", note: "$b_1=S_{xy}/S_{xx}=3/2=1.5$，正确。" },
        { text: "b₁ = 0.667", note: "把分子分母颠倒了。" },
        { text: "b₁ = 3", note: "忘了除以 $S_{xx}$。" },
      ],
      correctIndex: 0,
      explanation: "$S_{xy}=(-1)(-5/3)+0+(1)(4/3)=3$，$S_{xx}=2$，$b_1=1.5$；$b_0=11/3-1.5\\times2=0.667$。",
      verify: { expected: 1.5, display: "1.5" },
    },
    {
      id: "e87-2",
      level: "application",
      question: "某直线对三个点的残差为 2、−3、1。残差之和与残差平方和分别是多少？",
      options: [
        { text: "Σe = 0，SSE = 0", note: "平方后不会抵消。" },
        { text: "Σe = 0，SSE = 14", note: "正确：$4+9+1=14$。残差之和为 0 并不说明拟合很好。" },
        { text: "Σe = 6，SSE = 14", note: "残差有正有负，直接相加时要带符号。" },
      ],
      correctIndex: 1,
      explanation: "$\\sum e=2-3+1=0$；$\\mathrm{SSE}=2^2+(-3)^2+1^2=14$。这正说明了为什么要平方。",
      verify: { expected: 14, display: "SSE = 14" },
    },
    {
      id: "e87-3",
      level: "comprehensive",
      question: "小王手动画了一条直线，算得 SSE = 0.5。同一组数据的最小二乘直线 SSE 可能等于 0.8 吗？",
      options: [
        { text: "可能，手动直线有时比最小二乘更好", note: "最小二乘直线的 SSE 是所有直线中最小的。" },
        { text: "不能，最小二乘 SSE 一定 ≤ 0.5", note: "正确：$\\mathrm{SSE}(b_0,b_1)=\\mathrm{SSE}_{\\min}+(\\text{非负项})$。" },
        { text: "无法判断，要看 R²", note: "不需要 R²，SSE 分解直接给出结论。" },
      ],
      correctIndex: 1,
      explanation: "任何直线的 SSE = 最小 SSE + 截距偏差的平方项 + 斜率偏差的平方项，后两项非负，所以最小二乘 SSE ≤ 0.5，不能是 0.8。",
      verify: { expected: 0.5, display: "不能" },
    },
  ],
  summary: {
    concepts: [
      "残差 = 实际值 − 预测值，是竖直方向的误差。",
      "直接相加残差会正负抵消，所以把残差平方。",
      "最小二乘法：选择 $b_0,b_1$ 使 SSE 最小。",
      "最小二乘直线经过 $(\\bar x,\\bar y)$，残差之和为 0。",
    ],
    formulas: [
      "\\mathrm{SSE}=\\sum(y_i-\\hat y_i)^2",
      "b_1=\\dfrac{\\sum(x_i-\\bar x)(y_i-\\bar y)}{\\sum(x_i-\\bar x)^2}",
      "b_0=\\bar y-b_1\\bar x",
    ],
    conditions: ["x 不能全部相同（$S_{xx}>0$）", "关心的是竖直方向的预测误差", "没有严重异常值（平方会放大它们）"],
    pitfalls: ["只看残差之和", "以为经过最多点的直线最好", "混淆竖直距离与垂线距离", "忽视异常值对最小二乘的拉动"],
  },
  next: {
    title: "第 88 课：多元线性回归",
    reason: "一个自变量往往不够：销售额同时受广告、价格、人员等多个因素影响。最小二乘思想可以直接推广到多个自变量，只是要用矩阵来表达和求解。",
    questions: ["多个自变量时系数如何解释？", "矩阵形式 $Y=X\\beta+\\varepsilon$ 是什么意思？", "如果两个变量完全相关，会发生什么？"],
  },
};
