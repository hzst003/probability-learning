/**
 * 第 50 课综合练习册：5 道题。
 * 所有答案都由 moments.ts 里的计算函数实时算出，题面里的数字与答案不会不一致。
 */
import { fmt } from "../../phase08/utils/stats";
import type { Phase09WorkbookProblem, Phase09WorkbookStep } from "../types";
import {
  DEFAULT_PLANS,
  DEFAULT_PRICE,
  calculateCombinedVariance,
  calculateCovariance,
  calculateExpectation,
  evaluatePlan,
  linearExpectation,
  pairStats,
} from "../utils/moments";

/* ---------------- 第 1 题：总收益的期望 ---------------- */
const salesX = [
  { label: "10 件", value: 10, probability: 0.2 },
  { label: "20 件", value: 20, probability: 0.5 },
  { label: "30 件", value: 30, probability: 0.3 },
];
const salesY = [
  { label: "5 件", value: 5, probability: 0.4 },
  { label: "15 件", value: 15, probability: 0.6 },
];
const exX = calculateExpectation(salesX);
const exY = calculateExpectation(salesY);
const priceA = 30;
const priceB = 20;
const fixedCost = 300;
const q1Answer = linearExpectation(priceA, priceB, -fixedCost, exX, exY);

/* ---------------- 第 2 题：合并方差 ---------------- */
const sdA = 0.6;
const sdB = 0.5;
const covAB = -0.08;
const q2Var = calculateCombinedVariance(sdA * sdA, sdB * sdB, covAB);
const q2Naive = sdA * sdA + sdB * sdB;
const q2Sd = Math.sqrt(q2Var);

/* ---------------- 第 3 题：协方差 ---------------- */
const q3X = [8, 10, 12, 14, 16];
const q3Y = [20, 26, 22, 30, 32];
const q3 = pairStats(q3X, q3Y);
const q3CovPop = calculateCovariance(q3X, q3Y, "population") ?? 0;
const q3CovSample = calculateCovariance(q3X, q3Y, "sample") ?? 0;

/* ---------------- 第 4 题：相关系数 ---------------- */
const q4X = [48, 52, 50, 55, 60];
const q4Y = [30, 34, 31, 38, 42];
const q4 = pairStats(q4X, q4Y);
const q4Rho = q4.correlation ?? 0;

/* ---------------- 第 5 题：选择生产方案 ---------------- */
const q5Results = DEFAULT_PLANS.map((p) => evaluatePlan(p, DEFAULT_PRICE));
const q5BestNet = Math.max(...q5Results.map((r) => r.netProfit));
const q5Threshold = q5BestNet * 0.9;
const q5Eligible = q5Results.map((r) => r.netProfit >= q5Threshold - 1e-9);
let q5Pick = 0;
let q5PickSd = Infinity;
q5Results.forEach((r, i) => {
  if (q5Eligible[i] && r.sdTotal < q5PickSd) {
    q5Pick = i;
    q5PickSd = r.sdTotal;
  }
});

const n = (v: number, d = 2) => fmt(v, d);

export const workbookProblems: Phase09WorkbookProblem[] = [
  {
    id: "w50-1",
    title: "第 1 题：两种商品的总收益期望",
    level: "basic",
    question: "求每天总收益 $W=30X+20Y-300$ 的期望 $E(W)$（单位：元）。",
    background:
      "便利店每天卖商品 A 和商品 B。A 每件 30 元，B 每件 20 元，每天固定成本 300 元。两种商品的日销量 $X$、$Y$ 都是随机的（两种商品是否独立不影响期望的计算）。",
    data: [
      {
        title: "两种商品日销量的分布",
        headers: ["商品", "日销量取值（件）", "对应概率"],
        rows: [
          ["A（$X$）", "10 / 20 / 30", "0.2 / 0.5 / 0.3"],
          ["B（$Y$）", "5 / 15", "0.4 / 0.6"],
        ],
        note: "单价：A 30 元/件，B 20 元/件；固定成本 300 元/天。",
      },
    ],
    hints: [
      "先分别算 $E(X)$ 与 $E(Y)$：每个取值乘以它的概率，再加起来。",
      "再套用线性性质 $E(aX+bY+c)=aE(X)+bE(Y)+c$，这里不需要知道 $X$、$Y$ 之间的关系。",
      "注意固定成本是减去 300 元，也就是 $c=-300$。",
    ],
    steps: [
      { text: "A 的平均日销量：", tex: [`E(X)=10\\times0.2+20\\times0.5+30\\times0.3=2+10+9=${n(exX, 0)}\\ \\text{件}`] },
      { text: "B 的平均日销量：", tex: [`E(Y)=5\\times0.4+15\\times0.6=2+9=${n(exY, 0)}\\ \\text{件}`] },
      {
        text: "代入线性性质：",
        tex: [`E(W)=30E(X)+20E(Y)-300=30\\times${n(exX, 0)}+20\\times${n(exY, 0)}-300=${n(priceA * exX, 0)}+${n(priceB * exY, 0)}-300=${n(q1Answer, 0)}\\ \\text{元}`],
      },
    ],
    check: { kind: "number", label: "E(W)", expected: q1Answer, tolerance: 0.5, unit: "元", display: `${n(q1Answer, 0)} 元` },
    answer: `每天总收益的期望是 ${n(q1Answer, 0)} 元。`,
    explanation: [
      "线性性质：和的期望等于期望的和，常数倍可以提出来，常数项直接带上。",
      "即使“买了 A 的顾客也更愿意买 B”（X、Y 不独立），这个结果仍然成立——这是期望线性性质的最大优点。",
      "如果还想知道收益的波动，就需要方差，而且要考虑协方差（第 2 题）。",
    ],
  },
  {
    id: "w50-2",
    title: "第 2 题：两道工序误差的合并方差",
    level: "basic",
    question: "求总误差 $T=X+Y$ 的方差 $Var(T)$（单位：mm²），并说明为什么不能直接把方差相加。",
    background:
      "一个零件要经过两道工序，工序 A、B 产生的加工误差分别是 $X$、$Y$（mm）。因为两道工序共用同一台测量仪器，两个误差之间存在一点相互影响。",
    data: [
      {
        title: "已知数据",
        headers: ["量", "数值"],
        rows: [
          ["$\\sigma_X$（工序 A 误差的标准差）", "0.6 mm"],
          ["$\\sigma_Y$（工序 B 误差的标准差）", "0.5 mm"],
          ["$Cov(X,Y)$（协方差）", "−0.08 mm²"],
        ],
      },
    ],
    hints: [
      "先把标准差平方变成方差：$Var(X)=\\sigma_X^2$，$Var(Y)=\\sigma_Y^2$。",
      "套用 $Var(X+Y)=Var(X)+Var(Y)+2Cov(X,Y)$，注意最后一项有系数 2，并且协方差是负数。",
      "标准差 $\\sigma_T=\\sqrt{Var(T)}$。",
    ],
    steps: [
      { text: "两个方差：", tex: ["Var(X)=0.6^2=0.36,\\qquad Var(Y)=0.5^2=0.25"] },
      { text: "代入合并公式：", tex: [`Var(T)=0.36+0.25+2\\times(-0.08)=0.61-0.16=${n(q2Var)}\\ \\text{mm}^2`] },
      { text: "标准差：", tex: [`\\sigma_T=\\sqrt{${n(q2Var)}}\\approx${n(q2Sd, 4)}\\ \\text{mm}`] },
      { text: "对比忽略协方差的错误结果：", tex: [`Var(X)+Var(Y)=${n(q2Naive)}\\neq${n(q2Var)}`] },
    ],
    check: { kind: "number", label: "Var(T)", expected: q2Var, tolerance: 0.005, unit: "mm²", display: `${n(q2Var)} mm²` },
    answer: `Var(T)=${n(q2Var)} mm²，σ_T≈${n(q2Sd, 3)} mm。`,
    explanation: [
      "协方差为负，说明两个误差有互相抵消的倾向，所以合并后的方差比 0.61 更小。",
      `如果错误地直接相加，会高估总误差：0.61 比 ${n(q2Var)} 大了约 ${n(((q2Naive - q2Var) / q2Var) * 100, 0)}%。`,
      "若协方差为正，则合并方差大于直接相加的结果，低估风险。",
    ],
  },
  {
    id: "w50-3",
    title: "第 3 题：广告投入与销量的协方差",
    level: "application",
    question: "计算广告投入 $X$ 与销量 $Y$ 的总体协方差 $Cov(X,Y)$（分母取 $N=5$），并判断同向还是反向变化。",
    background: "一家网店连续 5 周记录了每周广告投入（千元）和每周销量（百件），想知道两者是否同向变化。",
    data: [
      {
        title: "5 周数据",
        headers: ["周", "广告投入 $x_i$（千元）", "销量 $y_i$（百件）"],
        rows: q3X.map((x, i) => [String(i + 1), String(x), String(q3Y[i])]),
      },
    ],
    hints: [
      "先算两个平均值 $\\bar{x}$、$\\bar{y}$，再算每一周的偏差 $x_i-\\bar{x}$、$y_i-\\bar{y}$。",
      "把每周两个偏差相乘，再把 5 个乘积相加，除以 $N=5$。",
      "可以在第 48 课的实验室里输入这 5 组数据核对。",
    ],
    steps: [
      { text: "平均值：", tex: [`\\bar{x}=\\dfrac{${q3X.reduce((a, b) => a + b, 0)}}{5}=${n(q3.meanX, 0)},\\qquad\\bar{y}=\\dfrac{${q3Y.reduce((a, b) => a + b, 0)}}{5}=${n(q3.meanY, 0)}`] },
      { text: "偏差：", tex: [`x_i-\\bar{x}:\\ ${q3.devX.map((v) => n(v, 0)).join(",\\ ")}`, `y_i-\\bar{y}:\\ ${q3.devY.map((v) => n(v, 0)).join(",\\ ")}`] },
      { text: "偏差乘积：", tex: [`${q3.products.map((v) => n(v, 0)).join(",\\ ")}\\ \\Rightarrow\\ \\text{合计}\\ ${n(q3.sumProducts, 0)}`] },
      { text: "总体协方差（除以 $N=5$）：", tex: [`Cov(X,Y)=\\dfrac{${n(q3.sumProducts, 0)}}{5}=${n(q3CovPop)}`] },
      { text: "如果是样本协方差，则除以 $n-1=4$：", tex: [`s_{XY}=\\dfrac{${n(q3.sumProducts, 0)}}{4}=${n(q3CovSample)}`] },
    ],
    check: { kind: "number", label: "Cov(X,Y)", expected: q3CovPop, tolerance: 0.05, display: n(q3CovPop) },
    answer: `Cov(X,Y)=${n(q3CovPop)}（正数：同向变化）；样本协方差为 ${n(q3CovSample)}。`,
    explanation: [
      "协方差为正：广告投入高于平均的周，销量也倾向于高于平均。",
      "总体协方差用 $N$，样本协方差用 $n-1$，两者不能混用。题目问的是 5 周这一个固定数据集的总体协方差。",
      "协方差为正只说明“一起变化”，不能由此断定“广告投入导致销量增加”。",
    ],
  },
  {
    id: "w50-4",
    title: "第 4 题：两台设备产量的相关系数",
    level: "application",
    question: "计算设备 A、B 产量的相关系数 $\\rho$（保留 3 位小数），并解释这个数字能说明什么、不能说明什么。",
    background: "5 天里两台设备的每日产量（单位：件/10）如下。主管想知道它们的产量是否“步调一致”。",
    data: [
      {
        title: "5 天产量",
        headers: ["日期", "设备 A $x_i$", "设备 B $y_i$"],
        rows: q4X.map((x, i) => [String(i + 1), String(x), String(q4Y[i])]),
      },
    ],
    hints: [
      "算出偏差平方和 $\\sum(x_i-\\bar{x})^2$、$\\sum(y_i-\\bar{y})^2$ 以及偏差乘积和 $\\sum(x_i-\\bar{x})(y_i-\\bar{y})$。",
      "相关系数可以直接用 $\\rho=\\dfrac{\\sum(x_i-\\bar{x})(y_i-\\bar{y})}{\\sqrt{\\sum(x_i-\\bar{x})^2\\sum(y_i-\\bar{y})^2}}$，分子分母的 $N$ 约掉了。",
      "可以在第 49 课的实验室里输入这 5 组数据核对（注意数据只有 5 组，结论要谨慎）。",
    ],
    steps: [
      { text: "平均值：", tex: [`\\bar{x}=${n(q4.meanX, 0)},\\qquad\\bar{y}=${n(q4.meanY, 0)}`] },
      { text: "偏差：", tex: [`x_i-\\bar{x}:\\ ${q4.devX.map((v) => n(v, 0)).join(",\\ ")}`, `y_i-\\bar{y}:\\ ${q4.devY.map((v) => n(v, 0)).join(",\\ ")}`] },
      {
        text: "三个和：",
        tex: [
          `\\sum(x_i-\\bar{x})^2=${n(q4.devX.reduce((s, v) => s + v * v, 0), 0)},\\quad\\sum(y_i-\\bar{y})^2=${n(q4.devY.reduce((s, v) => s + v * v, 0), 0)},\\quad\\sum(x_i-\\bar{x})(y_i-\\bar{y})=${n(q4.sumProducts, 0)}`,
        ],
      },
      {
        text: "代入：",
        tex: [
          `\\rho=\\dfrac{${n(q4.sumProducts, 0)}}{\\sqrt{${n(q4.devX.reduce((s, v) => s + v * v, 0), 0)}\\times${n(q4.devY.reduce((s, v) => s + v * v, 0), 0)}}}=\\dfrac{${n(q4.sumProducts, 0)}}{${n(Math.sqrt(q4.devX.reduce((s, v) => s + v * v, 0) * q4.devY.reduce((s, v) => s + v * v, 0)), 3)}}\\approx${n(q4Rho, 3)}`,
        ],
      },
    ],
    check: { kind: "number", label: "ρ", expected: q4Rho, tolerance: 0.002, display: n(q4Rho, 3) },
    answer: `ρ≈${n(q4Rho, 3)}：非常强的正线性相关。`,
    explanation: [
      "能说明：两台设备的产量几乎同升同降，散点接近一条上升的直线。",
      "不能说明：设备 A 导致设备 B 的产量变化。订单量、工作时间等共同因素也能造成同样的数据。",
      "只有 5 天数据，样本很少，相关系数不稳定，最好继续积累数据并配合散点图判断。",
    ],
  },
  {
    id: "w50-5",
    title: "第 5 题：用公开规则选择生产方案",
    level: "comprehensive",
    question: "销售部门提出规则：“先保留净收益期望不低于最高净收益 90% 的方案，再在其中选总产量标准差最小的方案。”按这个规则应选哪个方案？",
    background:
      "三个方案默认参数如下（每个方案两台相同的设备同时工作 8 小时，合格品售价 40 元/件，各小时之间相互独立）。请先算出各方案的净收益期望和总产量标准差。",
    data: [
      {
        title: "三个方案的参数",
        headers: ["方案", "平均产量 μ（件/小时/台）", "σ（件/小时/台）", "单位成本（元/件）", "合格率", "两台设备的 ρ"],
        rows: DEFAULT_PLANS.map((p) => [p.name, String(p.meanPerHour), String(p.sdPerHour), String(p.unitCost), `${n(p.passRate * 100, 1)}%`, n(p.rho, 1)]),
      },
      {
        title: "计算得到的指标（由程序按公式实时算出）",
        headers: ["方案", "预计总产量 E(T)（件）", "总方差 Var(T)（件²）", "σ(T)（件）", "净收益期望（元）", "是否达到 90% 线"],
        rows: q5Results.map((r, i) => [DEFAULT_PLANS[i].name, n(r.expectedOutput, 0), n(r.varTotal, 1), n(r.sdTotal, 2), n(r.netProfit, 0), q5Eligible[i] ? "是" : "否"]),
        highlightRows: [q5Pick],
        note: `最高净收益 ${n(q5BestNet, 0)} 元，90% 线 = ${n(q5Threshold, 1)} 元。`,
      },
    ],
    hints: [
      "先对每个方案算 $E(T)=2\\mu h$，每小时合并方差 $2\\sigma^2(1+\\rho)$，总方差 $Var(T)=h\\times$ 每小时合并方差。",
      "净收益期望 =（单价×合格率 − 单位成本）× $E(T)$。",
      "用第 50 课实验室里的滑块可以核对表中的数字（默认参数就是本题参数）。",
    ],
    steps: DEFAULT_PLANS.flatMap<Phase09WorkbookStep>((p, i) => {
      const r = q5Results[i];
      return [
        {
          text: `${p.name}：总产量与风险`,
          tex: [
            `E(T)=2\\times${p.meanPerHour}\\times${p.hours}=${n(r.expectedOutput, 0)}`,
            `Var(T)=${p.hours}\\times\\big(${p.sdPerHour}^2+${p.sdPerHour}^2+2\\times${n(r.covariance, 1)}\\big)=${p.hours}\\times${n(r.varHourCombined, 1)}=${n(r.varTotal, 1)},\\quad\\sigma_T=${n(r.sdTotal, 2)}`,
          ],
        },
        {
          text: `${p.name}：净收益期望`,
          tex: [`(${DEFAULT_PRICE}\\times${p.passRate}-${p.unitCost})\\times${n(r.expectedOutput, 0)}=${n(r.marginPerUnit, 2)}\\times${n(r.expectedOutput, 0)}=${n(r.netProfit, 0)}\\ \\text{元}`],
        },
      ];
    }).concat([
      { text: "应用规则：最高净收益与 90% 线", tex: [`${n(q5BestNet, 0)}\\times0.9=${n(q5Threshold, 1)}`] },
      { text: `达到 90% 线的方案：${DEFAULT_PLANS.filter((_, i) => q5Eligible[i]).map((p) => p.name).join("、")}；其中 σ(T) 最小的是 ${DEFAULT_PLANS[q5Pick].name}（σ(T)=${n(q5PickSd, 2)} 件）。` },
    ]),
    check: {
      kind: "choice",
      label: "你选择的方案",
      options: DEFAULT_PLANS.map((p) => p.name),
      correctIndex: q5Pick,
      display: DEFAULT_PLANS[q5Pick].name,
    },
    answer: `选 ${DEFAULT_PLANS[q5Pick].name}。`,
    explanation: [
      `${DEFAULT_PLANS[q5Pick].name} 的净收益期望 ${n(q5Results[q5Pick].netProfit, 0)} 元，达到最高净收益的 ${n((q5Results[q5Pick].netProfit / q5BestNet) * 100, 1)}%，同时波动最小。`,
      "平均产量最高的 A 并不最好：它的两台设备相关性强、σ 大，总方差很大，净收益期望反而最低。",
      "换一条规则（例如“净收益优先”）答案会不同——决策规则由经营目标决定，数学只负责把各项指标算清楚。",
    ],
  },
];

/** 供验证脚本使用的关键数值 */
export const workbookNumbers = {
  q1: q1Answer,
  q2: q2Var,
  q3: q3CovPop,
  q4: q4Rho,
  q5: q5Pick,
};
