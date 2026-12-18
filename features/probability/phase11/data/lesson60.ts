import type { Phase11LessonContent } from "../types";

export const lesson60: Phase11LessonContent = {
  id: 60,
  title: "二维数学期望与协方差",
  english: "Bivariate Expectation and Covariance",
  question: "长度和宽度的“平均水平”分别是多少？它们是同增同减，还是此消彼长？这种联动的强弱和方向怎样用一个数来衡量？",
  intro: {
    scenario:
      "工程师在质量报告里要写两件事：第一，产品长度、宽度的平均水平，也就是“中心点”在哪里；第二，两个尺寸是否联动。抽检的 4 件产品（A（100.2, 50.1）、B（99.8, 49.9）、C（100.5, 50.3）、D（99.9, 50.2））显示，长度偏大的产品宽度往往也偏大。如果机床调整后长度被压小，宽度会不会也跟着变小？需要一个数字来衡量“同增同减”的程度。",
    question: "怎样用数学期望描述中心 $(E(X),E(Y))$？怎样用协方差 $\\mathrm{Cov}(X,Y)$ 与相关系数 $\\rho$ 量化“长度与宽度的联动方向和强度”？",
    thinking: [
      "一维时 $E(X)=\\int xf_X(x)\\,dx$。二维时，求“平均长度”要不要用联合密度？",
      "如果长度偏大时宽度也偏大，两个“偏差”相乘的平均值是正的还是负的？",
      "协方差的数值大小依赖于单位（mm 还是 cm），有没有一个“没有单位、范围固定”的指标？",
      "两个变量相加后方差怎样变化？联动会让波动变大还是变小？",
    ],
    reveal:
      "二维期望：$E(X)=\\iint x\\,f(x,y)\\,dx\\,dy$，对二维正态就是中心 $\\mu_X=100$，$E(Y)=\\mu_Y=50$。协方差把两个偏差相乘再取平均：$\\mathrm{Cov}(X,Y)=E[(X-\\mu_X)(Y-\\mu_Y)]=E(XY)-E(X)E(Y)$。对默认参数 $\\mathrm{Cov}=\\rho\\sigma_X\\sigma_Y=0.4\\times0.4\\times0.3=0.048>0$，表示同增同减。去掉单位的相关系数 $\\rho=\\mathrm{Cov}/(\\sigma_X\\sigma_Y)=0.4$，总在 $-1$ 到 $1$ 之间。联动还影响总和的波动：$\\mathrm{Var}(X+Y)=\\sigma_X^2+\\sigma_Y^2+2\\mathrm{Cov}(X,Y)=0.346$，比独立时的 0.25 更大。",
  },
  analysis: {
    problems: [
      "二维随机变量的数学期望 $E(X)$、$E(Y)$、$E(XY)$ 怎样用联合密度计算？",
      "协方差 $\\mathrm{Cov}(X,Y)$ 的定义和计算公式是什么？它的正负、零分别代表什么？",
      "相关系数 $\\rho$ 怎样由协方差得到？为什么它的范围是 $[-1,1]$？",
      "协方差如何影响 $X+Y$ 的方差？“不相关”与“独立”是什么关系？",
    ],
    reasons: [
      "二维期望就是“数值 × 密度”再对整个平面积分：$E[g(X,Y)]=\\iint g(x,y)f(x,y)\\,dx\\,dy$。取 $g=x$ 得 $E(X)$，取 $g=xy$ 得 $E(XY)$。",
      "协方差衡量“偏差同号还是异号”：同时偏大或同时偏小，乘积为正；一大一小，乘积为负。取平均后，为正表示正相关，为负表示负相关，接近 0 表示没有线性联动。",
      "协方差带单位（$\\text{mm}^2$），数值大小不好比较。除以 $\\sigma_X\\sigma_Y$ 之后得到没有单位的相关系数，利用柯西—施瓦茨不等式可以证明 $|\\rho|\\le1$。",
      "$\\mathrm{Var}(X+Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)+2\\mathrm{Cov}(X,Y)$：同向联动会放大总和的波动，反向联动会抵消一部分波动。独立 ⟹ $\\mathrm{Cov}=0$，反过来一般不成立。",
    ],
  },
  data: {
    tables: [
      {
        title: "表 1：4 件抽检产品——计算样本协方差",
        headers: ["产品", "$x$", "$y$", "$x-\\bar x$（$\\bar x=100.1$）", "$y-\\bar y$（$\\bar y=50.125$）", "偏差乘积"],
        rows: [
          ["A", "100.2", "50.1", "0.1", "−0.025", "−0.0025"],
          ["B", "99.8", "49.9", "−0.3", "−0.225", "0.0675"],
          ["C", "100.5", "50.3", "0.4", "0.175", "0.0700"],
          ["D", "99.9", "50.2", "−0.2", "0.075", "−0.0150"],
          ["合计", "—", "—", "0", "0", "0.1200"],
        ],
        highlightRows: [4],
        note: "样本协方差（除以 $n=4$）$=0.12\\div4=0.03>0$：4 件产品大体上长的更宽。样本相关系数约 0.74，但样本只有 4 件，只能作粗略参考。",
      },
      {
        title: "表 2：二维正态默认参数下的数字特征（理论值）",
        headers: ["量", "公式", "数值"],
        rows: [
          ["$E(X)$", "$\\mu_X$", "100"],
          ["$E(Y)$", "$\\mu_Y$", "50"],
          ["$\\mathrm{Var}(X)$", "$\\sigma_X^2$", "$0.4^2=0.16$"],
          ["$\\mathrm{Var}(Y)$", "$\\sigma_Y^2$", "$0.3^2=0.09$"],
          ["$\\mathrm{Cov}(X,Y)$", "$\\rho\\sigma_X\\sigma_Y$", "$0.4\\times0.4\\times0.3=0.048$"],
          ["$E(XY)$", "$\\mu_X\\mu_Y+\\mathrm{Cov}$", "$5000+0.048=5000.048$"],
          ["$\\rho$", "$\\mathrm{Cov}/(\\sigma_X\\sigma_Y)$", "$0.048\\div0.12=0.4$"],
          ["$\\mathrm{Var}(X+Y)$", "$\\sigma_X^2+\\sigma_Y^2+2\\mathrm{Cov}$", "$0.16+0.09+0.096=0.346$"],
          ["$\\mathrm{Var}(X-Y)$", "$\\sigma_X^2+\\sigma_Y^2-2\\mathrm{Cov}$", "$0.25-0.096=0.154$"],
        ],
        highlightRows: [4, 6],
        note: "$\\mathrm{Cov}$ 的单位是 $\\text{mm}^2$，$\\rho$ 没有单位。",
      },
      {
        title: "表 3：不同相关系数的对比（$\\sigma_X=0.4,\\ \\sigma_Y=0.3$）",
        headers: ["$\\rho$", "$\\mathrm{Cov}=\\rho\\sigma_X\\sigma_Y$", "点云形状", "含义"],
        rows: [
          ["−0.8", "−0.096", "向右下倾斜", "强负相关：长度增大时宽度明显减小"],
          ["−0.5", "−0.060", "向右下倾斜", "负相关"],
          ["0", "0", "轴平行椭圆", "没有线性联动（二维正态下即独立）"],
          ["0.4", "0.048", "向右上倾斜", "弱到中等正相关（默认）"],
          ["0.8", "0.096", "向右上倾斜（很扁）", "强正相关：长度增大时宽度明显增大"],
        ],
        highlightRows: [3],
        note: "$\\rho$ 越接近 $\\pm1$，点越集中在一条直线附近；$\\rho=\\pm1$ 时完全落在一条直线上。",
      },
      {
        title: "表 4：条件均值线 $E(Y\\mid X=x)=50+0.3(x-100)$",
        headers: ["$x$（长度）", "$E(Y\\mid X=x)$（宽度的平均）", "与无条件均值 50 相比"],
        rows: [
          ["99.6", "49.88", "偏小"],
          ["100", "50", "相同"],
          ["100.4", "50.12", "偏大"],
        ],
        note: "斜率 $\\rho\\sigma_Y/\\sigma_X=0.4\\times0.3/0.4=0.3$：长度每增加 1 mm，宽度的平均值增加 0.3 mm。",
      },
    ],
    observations: [
      "4 件抽检产品的样本协方差为 $0.03>0$，与理论值 0.048 同号：长度和宽度同增同减。",
      "默认参数下 $\\mathrm{Cov}=0.048$，$\\rho=0.4$。因为 $\\sigma_X\\sigma_Y=0.12$，所以 $\\mathrm{Cov}$ 最大只能是 0.12（$\\rho=1$）。",
      "$\\mathrm{Var}(X+Y)=0.346$ 大于独立时的 $0.25$：正相关会放大总尺寸（长度 + 宽度）的波动。",
      "条件均值线斜率为 0.3：已知长度偏大 0.4 mm（100.4）时，宽度的平均值约为 50.12 mm。",
    ],
  },
  knowledge: [
    {
      id: "k60-1",
      title: "回顾：一维期望、方差与协方差",
      paragraphs: [
        "一维时 $E(X)=\\int xf_X(x)\\,dx$ 是“平均水平”，$\\mathrm{Var}(X)=E[(X-\\mu)^2]$ 是波动大小。第 48、49 课学过协方差与相关系数，本课把它们搬到连续型的联合密度上。",
      ],
      terms: [
        { term: "$E(X)$", meaning: "数学期望，平均水平" },
        { term: "$\\mathrm{Var}(X)$", meaning: "方差，波动大小；$\\sigma=\\sqrt{\\mathrm{Var}}$" },
      ],
    },
    {
      id: "k60-2",
      title: "二维数学期望：对联合密度积分",
      paragraphs: [
        "对二维连续型随机变量，函数 $g(X,Y)$ 的期望：$E[g(X,Y)]=\\iint g(x,y)\\,f(x,y)\\,dx\\,dy$。",
        "取 $g=x$ 得 $E(X)$；取 $g=y$ 得 $E(Y)$；取 $g=xy$ 得 $E(XY)$。对二维正态，$E(X)=\\mu_X=100$，$E(Y)=\\mu_Y=50$，就是密度山的山顶 $(100,50)$，即中心点。",
      ],
      steps: {
        title: "怎样计算二维期望",
        lines: ["第一步：写出要求平均的量 $g(x,y)$（例如 $x$、$y$ 或 $xy$）。", "第二步：乘以联合密度 $f(x,y)$。", "第三步：对整个平面做二重积分。"],
      },
    },
    {
      id: "k60-3",
      title: "协方差：偏差乘积的平均",
      paragraphs: [
        "协方差的定义：$\\mathrm{Cov}(X,Y)=E[(X-\\mu_X)(Y-\\mu_Y)]$。每件产品都有一个偏差乘积 $(x-\\mu_X)(y-\\mu_Y)$：两个偏差同号（同时偏大或偏小）为正，异号为负。",
        "把所有产品的乘积取平均，就是协方差。常用计算公式：$\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)$。",
      ],
      terms: [
        { term: "$\\mathrm{Cov}>0$", meaning: "正相关：同增同减" },
        { term: "$\\mathrm{Cov}<0$", meaning: "负相关：此消彼长" },
        { term: "$\\mathrm{Cov}=0$", meaning: "不相关：没有线性联动" },
      ],
      tip: { kind: "hint", text: "象限法：以中心 $(\\mu_X,\\mu_Y)$ 为原点把平面分成四块，点主要落在右上与左下 ⟹ 协方差为正；主要落在左上与右下 ⟹ 为负。" },
    },
    {
      id: "k60-4",
      title: "相关系数：去掉单位的协方差",
      paragraphs: [
        "协方差的单位是 $\\text{mm}^2$，而且数值大小依赖单位（改用 cm 会改变数值）。把它除以 $\\sigma_X\\sigma_Y$ 就得到没有单位的相关系数 $\\rho=\\dfrac{\\mathrm{Cov}(X,Y)}{\\sigma_X\\sigma_Y}$。",
        "性质：$-1\\le\\rho\\le1$。$\\rho=\\pm1$ 表示完全线性关系，$\\rho=0$ 表示没有线性关系，$|\\rho|$ 越大联动越强。",
      ],
      terms: [
        { term: "$\\rho$", meaning: "相关系数，无单位，$-1\\le\\rho\\le1$" },
        { term: "$\\sigma_X\\sigma_Y$", meaning: "两个标准差之积（默认 0.12）" },
      ],
    },
    {
      id: "k60-5",
      title: "联动怎样影响总和的方差",
      paragraphs: [
        "$\\mathrm{Var}(X+Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)+2\\mathrm{Cov}(X,Y)$。如果 $X,Y$ 同增同减（$\\mathrm{Cov}>0$），极端值会叠加，总和的波动变大；如果此消彼长（$\\mathrm{Cov}<0$），则互相抵消，波动变小。",
        "差的方差 $\\mathrm{Var}(X-Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)-2\\mathrm{Cov}(X,Y)$，符号相反。",
      ],
      tip: { kind: "warn", text: "不能把 $\\mathrm{Var}(X+Y)$ 写成 $\\mathrm{Var}(X)+\\mathrm{Var}(Y)$：只有当 $X,Y$ 不相关（例如独立）时才相等。" },
    },
    {
      id: "k60-6",
      title: "均值线与相关系数的几何画法",
      paragraphs: [
        "在散点图上画竖线 $x=\\mu_X$ 和横线 $y=\\mu_Y$，把平面分成四个象限，交点就是中心。点集中在右上—左下象限 ⟹ 正相关。",
        "条件均值线 $E(Y\\mid X=x)=\\mu_Y+\\rho\\dfrac{\\sigma_Y}{\\sigma_X}(x-\\mu_X)$ 是一条经过中心的直线，斜率由 $\\rho$ 决定：$\\rho>0$ 向上，$\\rho<0$ 向下。",
      ],
    },
    {
      id: "k60-7",
      title: "不相关与独立的关系",
      paragraphs: [
        "独立 ⟹ $E(XY)=E(X)E(Y)$ ⟹ $\\mathrm{Cov}=0$（不相关）。",
        "反过来，不相关只是没有“线性联动”，不一定独立（第 59 课）。只有二维正态分布中，不相关与独立等价。",
      ],
    },
  ],
  derivations: [
    {
      title: "协方差计算公式的推导",
      steps: [
        { text: "从定义出发，展开乘积：", tex: ["\\mathrm{Cov}(X,Y)=E[(X-\\mu_X)(Y-\\mu_Y)]=E[XY-\\mu_YX-\\mu_XY+\\mu_X\\mu_Y]"] },
        { text: "期望是线性的，逐项取期望，$E(X)=\\mu_X$，$E(Y)=\\mu_Y$：", tex: ["=E(XY)-\\mu_Y\\mu_X-\\mu_X\\mu_Y+\\mu_X\\mu_Y"] },
        { text: "合并同类项：", tex: ["\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)"] },
      ],
      conclusion: "计算时只需要 $E(XY)$ 与两个均值，不必逐点计算偏差。",
    },
    {
      title: "默认参数下的协方差与相关系数",
      steps: [
        { text: "二维正态中 $\\mathrm{Cov}(X,Y)=\\rho\\sigma_X\\sigma_Y$，代入数据：", tex: ["\\mathrm{Cov}(X,Y)=0.4\\times0.4\\times0.3=0.048"] },
        { text: "对应的 $E(XY)$：", tex: ["E(XY)=E(X)E(Y)+\\mathrm{Cov}=100\\times50+0.048=5000.048"] },
        { text: "由定义反推相关系数：", tex: ["\\rho=\\dfrac{\\mathrm{Cov}}{\\sigma_X\\sigma_Y}=\\dfrac{0.048}{0.4\\times0.3}=\\dfrac{0.048}{0.12}=0.4"] },
      ],
      conclusion: "协方差 0.048 > 0，相关系数 0.4：长度与宽度正相关。",
    },
    {
      title: "$\\mathrm{Var}(X+Y)$ 的推导与计算",
      steps: [
        { text: "$X+Y$ 的均值是 $\\mu_X+\\mu_Y$，偏差为 $(X-\\mu_X)+(Y-\\mu_Y)$。平方后取期望：", tex: ["\\mathrm{Var}(X+Y)=E\\{[(X-\\mu_X)+(Y-\\mu_Y)]^2\\}"] },
        { text: "展开三项：", tex: ["=E(X-\\mu_X)^2+E(Y-\\mu_Y)^2+2E[(X-\\mu_X)(Y-\\mu_Y)]"] },
        { text: "每一项都对应已知量：", tex: ["\\mathrm{Var}(X+Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)+2\\mathrm{Cov}(X,Y)"] },
        { text: "代入数值：", tex: ["=0.16+0.09+2\\times0.048=0.25+0.096=0.346"] },
      ],
      conclusion: "$\\mathrm{Var}(X+Y)=0.346$，比独立时的 0.25 增大了约 38%：正相关放大了总尺寸的波动。",
    },
    {
      title: "4 件抽检产品的样本协方差与相关系数",
      steps: [
        { text: "先算样本均值：", tex: ["\\bar x=100.1,\\qquad\\bar y=50.125"] },
        { text: "偏差乘积相加（见表 1）：", tex: ["\\sum(x_i-\\bar x)(y_i-\\bar y)=-0.0025+0.0675+0.0700-0.0150=0.12"] },
        { text: "样本协方差（除以 $n=4$）：", tex: ["s_{XY}=\\dfrac{0.12}{4}=0.03"] },
        { text: "样本方差：$s_X^2=0.30/4=0.075$，$s_Y^2=0.0875/4=0.021875$，样本相关系数：", tex: ["r=\\dfrac{0.03}{\\sqrt{0.075}\\sqrt{0.021875}}\\approx0.74"] },
      ],
      conclusion: "样本协方差 0.03 > 0，同样说明正相关。样本很小，数值与理论的 0.048、0.4 有差距是正常的，增大样本后会趋近理论值。",
    },
    {
      title: "相关系数与条件均值线的斜率",
      steps: [
        { text: "二维正态中，已知 $X=x$ 后，$Y$ 的条件均值是线性的：", tex: ["E(Y\\mid X=x)=\\mu_Y+\\rho\\dfrac{\\sigma_Y}{\\sigma_X}(x-\\mu_X)"] },
        { text: "代入默认参数：", tex: ["E(Y\\mid X=x)=50+0.4\\times\\dfrac{0.3}{0.4}(x-100)=50+0.3(x-100)"] },
        { text: "在 $x=100.4$ 时：", tex: ["E(Y\\mid X=100.4)=50+0.3\\times0.4=50.12"] },
      ],
      conclusion: "长度偏大 0.4 mm 时，宽度的平均值偏大 0.12 mm：相关系数越大，条件均值线越陡。",
    },
  ],
  formulas: [
    {
      title: "二维数学期望",
      latex: "E[g(X,Y)]=\\iint g(x,y)\\,f(x,y)\\,dx\\,dy",
      symbols: [
        { symbol: "g(x,y)", meaning: "要求平均的量（$x$、$y$ 或 $xy$）" },
        { symbol: "f(x,y)", meaning: "联合密度" },
      ],
      substitution: ["E(X)=\\iint xf\\,dx\\,dy=100", "E(Y)=\\iint yf\\,dx\\,dy=50"],
      explanation: "二维正态的期望就是山顶位置 $(\\mu_X,\\mu_Y)$。",
    },
    {
      title: "协方差",
      latex: "\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)",
      symbols: [
        { symbol: "E(XY)", meaning: "$XY$ 的数学期望" },
        { symbol: "E(X),E(Y)", meaning: "两个均值" },
      ],
      substitution: ["\\mathrm{Cov}=5000.048-100\\times50", "=0.048"],
      explanation: "正数表示正相关，负数表示负相关，0 表示不相关。",
    },
    {
      title: "协方差的定义（偏差乘积的平均）",
      latex: "\\mathrm{Cov}(X,Y)=E[(X-\\mu_X)(Y-\\mu_Y)]",
      symbols: [
        { symbol: "X-\\mu_X", meaning: "长度的偏差" },
        { symbol: "Y-\\mu_Y", meaning: "宽度的偏差" },
      ],
      substitution: ["s_{XY}=\\dfrac14\\sum(x_i-\\bar x)(y_i-\\bar y)", "=\\dfrac{0.12}{4}=0.03\\ \\text{（样本）}"],
      explanation: "偏差同号乘积为正，异号为负。",
    },
    {
      title: "相关系数",
      latex: "\\rho=\\dfrac{\\mathrm{Cov}(X,Y)}{\\sigma_X\\sigma_Y},\\qquad -1\\le\\rho\\le1",
      symbols: [
        { symbol: "\\sigma_X,\\sigma_Y", meaning: "标准差" },
      ],
      substitution: ["\\rho=\\dfrac{0.048}{0.4\\times0.3}", "=0.4"],
      explanation: "无单位，越接近 $\\pm1$ 线性关系越强。",
    },
    {
      title: "和与差的方差",
      latex: "\\mathrm{Var}(X\\pm Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)\\pm2\\mathrm{Cov}(X,Y)",
      symbols: [
        { symbol: "\\pm", meaning: "和取 $+$，差取 $-$" },
      ],
      substitution: ["\\mathrm{Var}(X+Y)=0.16+0.09+2\\times0.048=0.346", "\\mathrm{Var}(X-Y)=0.25-0.096=0.154"],
      explanation: "正相关使和的方差变大、差的方差变小。",
    },
  ],
  figures: [
    {
      id: "mean-lines",
      title: "均值线：两条直线交于中心",
      caption: "竖线 $x=\\mu_X=100$ 与横线 $y=\\mu_Y=50$ 把散点图分成四个象限，交点就是中心 $(E(X),E(Y))$。点主要落在右上与左下象限，偏差乘积多为正，所以 $\\mathrm{Cov}>0$（$\\rho=0.4$）。",
    },
    {
      id: "corr-compare",
      title: "不同相关系数的散点图对比",
      caption: "从左到右依次是 $\\rho<0$（向右下倾斜）、$\\rho=0$（轴平行椭圆）、$\\rho>0$（向右上倾斜）。$|\\rho|$ 越大，点越紧密地聚集在一条直线附近。",
    },
  ],
  interactive: {
    id: "covarianceLab2d",
    title: "互动实验：协方差与相关系数实验室",
    description:
      "调节 $\\rho$、$\\sigma_X$、$\\sigma_Y$，系统模拟一批产品，画出散点图并标出均值线，同时显示样本均值、样本协方差、样本相关系数，与理论值 $\\mathrm{Cov}=\\rho\\sigma_X\\sigma_Y$、$\\rho$ 对照；还会显示 $\\mathrm{Var}(X+Y)$ 与独立时的差别。可以观察 $\\rho$ 的正负如何改变点云方向，样本量增大时样本协方差如何趋近理论值。",
  },
  cases: [
    {
      title: "判断机床是否“同向漂移”",
      field: "工业生产",
      scenario: "每小时抽检一件产品，记录 $(X,Y)$，想知道长度与宽度是否同向漂移。",
      steps: ["画散点图并标出均值线，看点是否集中在右上与左下。", "计算样本协方差与相关系数：若 $\\rho\\approx0.4$ 以上，说明显著正相关。", "找出共同原因（如共用电源、刀具磨损）并检修。"],
      result: "协方差/相关系数把“感觉联动”变成可以监控的数字。",
    },
    {
      title: "总尺寸（长 + 宽）的公差设计",
      field: "装配设计",
      scenario: "两个零件的长度和宽度要拼接成一个整体，总尺寸 $X+Y$ 必须控制在公差内。",
      steps: ["$\\mathrm{Var}(X+Y)=\\sigma_X^2+\\sigma_Y^2+2\\mathrm{Cov}$。", "若 $\\rho=0.4$，方差为 0.346（标准差约 0.588 mm），而独立时只有 0.25（标准差 0.5 mm）。", "因此需要为联动留出更大的公差，或设法降低 $\\rho$。"],
      result: "忽略协方差会低估总尺寸的波动，导致装配失败率偏高。",
    },
    {
      title: "投资组合的风险（跨领域类比）",
      field: "金融",
      scenario: "两只股票收益 $X,Y$ 的方差分别为 0.16 与 0.09，相关系数为 $-0.5$，投资者各买一份，总收益为 $X+Y$。",
      steps: ["$\\mathrm{Cov}=-0.5\\times0.4\\times0.3=-0.06$。", "总收益 $X+Y$ 的方差 $=0.16+0.09+2\\times(-0.06)=0.13$。", "负相关使风险比独立时的 0.25 小很多，这就是“分散投资”的数学原理。"],
      result: "协方差为负时，两个量的波动互相抵消；这个思想不仅用于工厂，也用于金融。",
    },
  ],
  exercises: [
    {
      id: "e60-1",
      level: "basic",
      question: "已知 $E(X)=100$，$E(Y)=50$，$E(XY)=5000.048$。则协方差 $\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)$ 等于多少？",
      options: [
        { text: "0.048", note: "$5000.048-100\\times50=5000.048-5000=0.048$，正确。" },
        { text: "5000.048", note: "这是 $E(XY)$ 本身，还没有减去 $E(X)E(Y)$。" },
        { text: "-0.048", note: "符号错了：$E(XY)$ 比 $E(X)E(Y)$ 大，协方差为正。" },
      ],
      correctIndex: 0,
      explanation: "$\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)=5000.048-5000=0.048>0$，正相关。",
      verify: { expected: 0.048, display: "0.048" },
    },
    {
      id: "e60-2",
      level: "application",
      question: "已知 $\\mathrm{Cov}(X,Y)=0.048$，$\\sigma_X=0.4$，$\\sigma_Y=0.3$。相关系数 $\\rho=\\mathrm{Cov}/(\\sigma_X\\sigma_Y)$ 是多少？",
      options: [
        { text: "0.4", note: "$0.048\\div(0.4\\times0.3)=0.048\\div0.12=0.4$，正确。" },
        { text: "0.12", note: "0.12 是 $\\sigma_X\\sigma_Y$，是分母，不是相关系数。" },
        { text: "1", note: "$\\rho=1$ 要求完全线性关系，这里 $\\rho=0.4$。" },
      ],
      correctIndex: 0,
      explanation: "$\\rho=0.048/0.12=0.4$，在 $[-1,1]$ 之间，为中等偏弱的正相关。",
      verify: { expected: 0.4, display: "0.4" },
    },
    {
      id: "e60-3",
      level: "comprehensive",
      question: "默认参数下 $\\mathrm{Var}(X)=0.16$，$\\mathrm{Var}(Y)=0.09$，$\\mathrm{Cov}(X,Y)=0.048$。则总尺寸 $X+Y$ 的方差 $\\mathrm{Var}(X+Y)$ 是多少？",
      options: [
        { text: "0.346", note: "$0.16+0.09+2\\times0.048=0.346$，正确。" },
        { text: "0.25", note: "$0.16+0.09=0.25$，忘了加 $2\\mathrm{Cov}$，只有 $X,Y$ 不相关时才成立。" },
        { text: "0.154", note: "$0.25-0.096=0.154$ 是 $\\mathrm{Var}(X-Y)$，符号用错了。" },
      ],
      correctIndex: 0,
      explanation: "$\\mathrm{Var}(X+Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)+2\\mathrm{Cov}(X,Y)=0.16+0.09+0.096=0.346$。正相关使总和的波动比独立时（0.25）更大。",
      verify: { expected: 0.346, display: "0.346" },
    },
  ],
  summary: {
    concepts: [
      "二维期望：$E[g(X,Y)]=\\iint g\\,f\\,dx\\,dy$；二维正态的 $E(X)=\\mu_X$，$E(Y)=\\mu_Y$。",
      "协方差 $\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)$：正为同增同减，负为此消彼长，0 为不相关。",
      "相关系数 $\\rho=\\mathrm{Cov}/(\\sigma_X\\sigma_Y)$：无单位，范围 $[-1,1]$。",
      "$\\mathrm{Var}(X+Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)+2\\mathrm{Cov}(X,Y)$：正相关放大波动。",
      "独立 ⟹ 不相关；不相关不一定独立（二维正态除外）。",
    ],
    formulas: [
      "\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)=0.048",
      "\\rho=\\dfrac{\\mathrm{Cov}(X,Y)}{\\sigma_X\\sigma_Y}=0.4",
      "\\mathrm{Var}(X+Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)+2\\mathrm{Cov}(X,Y)=0.346",
    ],
    conditions: ["计算 $\\rho$ 要求 $\\sigma_X>0$、$\\sigma_Y>0$。", "$\\mathrm{Var}(X+Y)=\\mathrm{Var}(X)+\\mathrm{Var}(Y)$ 仅当 $\\mathrm{Cov}=0$ 时成立。"],
    pitfalls: [
      "忘记减去 $E(X)E(Y)$，把 $E(XY)$ 当成协方差。",
      "把协方差的数值大小当作相关强弱（它依赖单位，应看 $\\rho$）。",
      "认为 $\\rho=0$ 就一定独立（只有二维正态成立）。",
      "计算 $\\mathrm{Var}(X+Y)$ 时漏掉 $2\\mathrm{Cov}$ 一项，或把和与差的符号弄反。",
    ],
  },
  next: {
    title: "第 61 课：大数定律",
    reason: "本阶段研究的是随机变量的分布与数字特征。下一阶段研究：试验次数越来越多时，样本平均与频率会稳定到什么值？这就是大数定律，它是用频率估计概率、用 Monte Carlo 模拟验证积分的理论依据。",
    questions: ["样本平均为什么会越来越稳定？", "频率为什么能近似概率？", "要让估计误差变小，需要多少次试验？"],
  },
};
