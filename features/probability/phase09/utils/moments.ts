/**
 * 第 46—50 课（期望的性质、方差的性质、协方差、相关系数、数字特征综合应用）共用的计算与模拟工具。
 *
 * 设计约定：
 * - 全部是纯函数，不依赖 React。
 * - 基础的平均值、总体方差、随机数、格式化等函数直接复用 phase08/utils/stats.ts，不重复实现。
 * - 总体（分母 N）与样本（分母 n−1）的方差、协方差分开计算，由 `kind` 参数明确指定。
 * - 数据不足、含 NaN/Infinity、标准差为 0 时，函数返回 `null`（表示“无法计算”），不会返回 NaN。
 * - 随机模拟只使用确定性的 `createRng(seed)`；真正的随机种子只能在点击按钮等事件里通过 `randomSeed()` 获取。
 */

import {
  clamp,
  createRng,
  expectation,
  mean,
  roundTo,
  safe,
  standardNormals,
  type Outcome,
} from "../../phase08/utils/stats";

export type MomentKind = "population" | "sample";

/** 浮点比较用的极小量：平方和低于它就视为“没有波动” */
const SPREAD_EPSILON = 1e-12;

/* ------------------------------------------------------------------ */
/* 数据清洗                                                             */
/* ------------------------------------------------------------------ */

/** 只保留有限数字 */
export function cleanValues(values: readonly number[]): number[] {
  return values.filter((v) => Number.isFinite(v));
}

/** 按位置配对 (x_i, y_i)，丢弃任何一个不是有限数的数据对；长度不同时取较短的一组 */
export function cleanPairs(xs: readonly number[], ys: readonly number[]): { xs: number[]; ys: number[] } {
  const n = Math.min(xs.length, ys.length);
  const cx: number[] = [];
  const cy: number[] = [];
  for (let i = 0; i < n; i += 1) {
    if (Number.isFinite(xs[i]) && Number.isFinite(ys[i])) {
      cx.push(xs[i]);
      cy.push(ys[i]);
    }
  }
  return { xs: cx, ys: cy };
}

/* ------------------------------------------------------------------ */
/* 期望的性质（第 46 课）                                                */
/* ------------------------------------------------------------------ */

/** 离散型数学期望 E(X)=Σ x·P(X=x) */
export function calculateExpectation(outcomes: readonly Outcome[]): number {
  return expectation(outcomes);
}

/** 线性性质：E(aX+bY+c)=a·E(X)+b·E(Y)+c（不要求 X、Y 独立） */
export function linearExpectation(a: number, b: number, c: number, expectX: number, expectY: number): number {
  return safe(a) * safe(expectX) + safe(b) * safe(expectY) + safe(c);
}

/** 联合分布列中的一格：X=x 且 Y=y 的概率 */
export interface JointCell {
  x: number;
  y: number;
  probability: number;
}

/** 联合分布下的期望 E[f(X,Y)] = Σ f(x,y)·P(X=x,Y=y) */
export function jointExpectation(cells: readonly JointCell[], f: (x: number, y: number) => number): number {
  return cells.reduce((sum, cell) => sum + safe(f(cell.x, cell.y)) * safe(cell.probability), 0);
}

/** 联合分布下 f(X,Y) 的方差：Σ (f−E f)²·P */
export function jointVariance(cells: readonly JointCell[], f: (x: number, y: number) => number): number {
  const mu = jointExpectation(cells, f);
  return cells.reduce((sum, cell) => sum + (safe(f(cell.x, cell.y)) - mu) ** 2 * safe(cell.probability), 0);
}

/** 联合分布下的协方差 Cov(X,Y)=E[(X−E X)(Y−E Y)] */
export function jointCovariance(cells: readonly JointCell[]): number {
  const mx = jointExpectation(cells, (x) => x);
  const my = jointExpectation(cells, (_, y) => y);
  return jointExpectation(cells, (x, y) => (x - mx) * (y - my));
}

/** 边缘分布：把联合分布列中同一个 x（或 y）的概率合并 */
export function marginal(cells: readonly JointCell[], axis: "x" | "y"): Outcome[] {
  const map = new Map<number, number>();
  for (const cell of cells) {
    const key = axis === "x" ? cell.x : cell.y;
    map.set(key, (map.get(key) ?? 0) + safe(cell.probability));
  }
  return [...map.entries()]
    .sort((p, q) => p[0] - q[0])
    .map(([value, probability]) => ({ label: String(value), value, probability }));
}

/** X 与 Y 是否独立：每一格都满足 P(X=x,Y=y)=P(X=x)·P(Y=y) */
export function isIndependent(cells: readonly JointCell[], tolerance = 1e-9): boolean {
  const px = marginal(cells, "x");
  const py = marginal(cells, "y");
  return cells.every((cell) => {
    const a = px.find((o) => o.value === cell.x)?.probability ?? 0;
    const b = py.find((o) => o.value === cell.y)?.probability ?? 0;
    return Math.abs(cell.probability - a * b) <= tolerance;
  });
}

/* ------------------------------------------------------------------ */
/* 方差、协方差、相关系数                                                 */
/* ------------------------------------------------------------------ */

/**
 * 方差。population：分母 N（至少 1 个数据）；sample：分母 n−1（至少 2 个数据）。
 * 数据不足时返回 null。
 */
export function calculateVariance(values: readonly number[], kind: MomentKind = "population"): number | null {
  const clean = cleanValues(values);
  const n = clean.length;
  if (n < (kind === "sample" ? 2 : 1)) {
    return null;
  }
  const mu = mean(clean);
  const sum = clean.reduce((s, v) => s + (v - mu) ** 2, 0);
  return sum / (kind === "sample" ? n - 1 : n);
}

/** 标准差 = √方差；数据不足返回 null */
export function calculateStd(values: readonly number[], kind: MomentKind = "population"): number | null {
  const variance = calculateVariance(values, kind);
  return variance === null ? null : Math.sqrt(variance);
}

/** 协方差。population：分母 N（至少 1 对数据）；sample：分母 n−1（至少 2 对数据）。数据不足返回 null。 */
export function calculateCovariance(xs: readonly number[], ys: readonly number[], kind: MomentKind = "population"): number | null {
  const pair = cleanPairs(xs, ys);
  const n = pair.xs.length;
  if (n < (kind === "sample" ? 2 : 1)) {
    return null;
  }
  const mx = mean(pair.xs);
  const my = mean(pair.ys);
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    sum += (pair.xs[i] - mx) * (pair.ys[i] - my);
  }
  return sum / (kind === "sample" ? n - 1 : n);
}

/**
 * 皮尔逊相关系数 ρ = Cov(X,Y) / (σ_X σ_Y)，结果限制在 [−1, 1]。
 * 少于 2 对数据，或 X、Y 任意一个没有波动（标准差为 0）时无法计算，返回 null。
 * 分子分母的 N（或 n−1）会约掉，所以总体、样本两种口径得到同一个相关系数。
 */
export function calculateCorrelation(xs: readonly number[], ys: readonly number[]): number | null {
  const pair = cleanPairs(xs, ys);
  const n = pair.xs.length;
  if (n < 2) {
    return null;
  }
  const mx = mean(pair.xs);
  const my = mean(pair.ys);
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = pair.xs[i] - mx;
    const dy = pair.ys[i] - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  if (sxx < SPREAD_EPSILON || syy < SPREAD_EPSILON) {
    return null;
  }
  return clamp(sxy / Math.sqrt(sxx * syy), -1, 1);
}

/** 组合方差：Var(aX+bY)=a²Var(X)+b²Var(Y)+2ab·Cov(X,Y)。a=b=1 时就是 Var(X+Y)=Var(X)+Var(Y)+2Cov(X,Y)。 */
export function calculateCombinedVariance(varX: number, varY: number, cov: number, a = 1, b = 1): number {
  return a * a * safe(varX) + b * b * safe(varY) + 2 * a * b * safe(cov);
}

/** 由相关系数还原协方差：Cov = ρ·σ_X·σ_Y */
export function covarianceFromCorrelation(rho: number, sdX: number, sdY: number): number {
  return safe(rho) * safe(sdX) * safe(sdY);
}

export interface PairStats {
  /** 参与计算的有效数据对数 */
  n: number;
  meanX: number;
  meanY: number;
  /** x_i − x̄ */
  devX: number[];
  /** y_i − ȳ */
  devY: number[];
  /** (x_i − x̄)(y_i − ȳ) */
  products: number[];
  sumProducts: number;
  /** 总体方差、标准差（分母 N）；没有数据时为 null */
  varX: number | null;
  varY: number | null;
  sdX: number | null;
  sdY: number | null;
  /** 总体协方差（分母 N） */
  covPopulation: number | null;
  /** 样本协方差（分母 n−1），n<2 时为 null */
  covSample: number | null;
  /** 相关系数，无法计算时为 null */
  correlation: number | null;
}

/** 一次性算出协方差、相关系数所需的全部中间量（页面表格与图表都用它） */
export function pairStats(xs: readonly number[], ys: readonly number[]): PairStats {
  const pair = cleanPairs(xs, ys);
  const n = pair.xs.length;
  const meanX = mean(pair.xs);
  const meanY = mean(pair.ys);
  const devX = pair.xs.map((x) => x - meanX);
  const devY = pair.ys.map((y) => y - meanY);
  const products = devX.map((d, i) => d * devY[i]);
  const sumProducts = products.reduce((s, p) => s + p, 0);
  return {
    n,
    meanX,
    meanY,
    devX,
    devY,
    products,
    sumProducts,
    varX: calculateVariance(pair.xs, "population"),
    varY: calculateVariance(pair.ys, "population"),
    sdX: calculateStd(pair.xs, "population"),
    sdY: calculateStd(pair.ys, "population"),
    covPopulation: n >= 1 ? sumProducts / n : null,
    covSample: n >= 2 ? sumProducts / (n - 1) : null,
    correlation: calculateCorrelation(pair.xs, pair.ys),
  };
}

export interface RegressionLine {
  slope: number;
  intercept: number;
}

/** 最小二乘回归直线 y = intercept + slope·x；少于 2 个点或 x 没有波动时返回 null */
export function leastSquaresLine(xs: readonly number[], ys: readonly number[]): RegressionLine | null {
  const pair = cleanPairs(xs, ys);
  const n = pair.xs.length;
  if (n < 2) {
    return null;
  }
  const mx = mean(pair.xs);
  const my = mean(pair.ys);
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i += 1) {
    sxx += (pair.xs[i] - mx) ** 2;
    sxy += (pair.xs[i] - mx) * (pair.ys[i] - my);
  }
  if (sxx < SPREAD_EPSILON) {
    return null;
  }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

/** 偏相关：把 z 的影响（线性部分）从 x、y 中扣掉之后，x、y 剩下的相关系数 */
export function partialCorrelation(xs: readonly number[], ys: readonly number[], zs: readonly number[]): number | null {
  const n = Math.min(xs.length, ys.length, zs.length);
  const x = xs.slice(0, n);
  const y = ys.slice(0, n);
  const z = zs.slice(0, n);
  const lineX = leastSquaresLine(z, x);
  const lineY = leastSquaresLine(z, y);
  if (!lineX || !lineY) {
    return null;
  }
  const rx = x.map((v, i) => v - (lineX.intercept + lineX.slope * z[i]));
  const ry = y.map((v, i) => v - (lineY.intercept + lineY.slope * z[i]));
  return calculateCorrelation(rx, ry);
}

/** 用文字描述相关系数的强弱与方向（仅描述线性相关，不涉及因果） */
export function describeCorrelation(rho: number | null): { label: string; tone: "green" | "red" | "orange" | "blue" } {
  if (rho === null) {
    return { label: "无法计算", tone: "orange" };
  }
  const abs = Math.abs(rho);
  const strength = abs >= 0.9 ? "极强" : abs >= 0.7 ? "强" : abs >= 0.4 ? "中等" : abs >= 0.2 ? "较弱" : "几乎没有";
  if (abs < 0.2) {
    return { label: "几乎没有线性相关", tone: "blue" };
  }
  return rho > 0 ? { label: `${strength}的正线性相关`, tone: "green" } : { label: `${strength}的负线性相关`, tone: "red" };
}

/* ------------------------------------------------------------------ */
/* 模拟数据：保证样本相关系数与设定值一致                                   */
/* ------------------------------------------------------------------ */

/** 把数据变成“平均值 0、总体方差 1”；数据没有波动时返回 null */
function standardize(values: readonly number[]): number[] | null {
  const n = values.length;
  if (n === 0) {
    return null;
  }
  const mu = mean(values);
  const variance = values.reduce((s, v) => s + (v - mu) ** 2, 0) / n;
  if (variance < SPREAD_EPSILON) {
    return null;
  }
  const sd = Math.sqrt(variance);
  return values.map((v) => (v - mu) / sd);
}

/**
 * 生成两列“标准化”的数据 (a, b)：平均值都是 0、总体方差都是 1，
 * 并且样本相关系数恰好等于 rho（不是“大约”）。
 *
 * 做法：先抽两列独立的标准正态数据 → 标准化 a → 把第二列中与 a 线性相关的部分扣掉（正交化）→ 标准化得到 e，
 * 再令 b = ρ·a + √(1−ρ²)·e。因为 a、e 的样本协方差为 0、方差为 1，所以 Cov(a,b)=ρ，Var(b)=ρ²+(1−ρ²)=1。
 * 数据少于 3 个时无法构造，退化为 b = ±a（|ρ|=1）或 b=0。
 */
export function correlatedStandardPair(n: number, rho: number, seed: number): { a: number[]; b: number[] } {
  const count = Math.max(0, Math.floor(safe(n)));
  const r = clamp(safe(rho), -1, 1);
  if (count < 3) {
    const base = count === 2 ? [-1, 1] : Array.from({ length: count }, () => 0);
    return { a: base, b: base.map((v) => (r < 0 ? -v : v)) };
  }
  const raw1 = standardNormals(count, seed);
  const raw2 = standardNormals(count, (seed ^ 0x9e3779b9) >>> 0);
  const a = standardize(raw1) ?? Array.from({ length: count }, (_, i) => (i % 2 === 0 ? -1 : 1));
  const mu2 = mean(raw2);
  const projection = raw2.reduce((s, v, i) => s + (v - mu2) * a[i], 0) / count;
  const residual = raw2.map((v, i) => v - mu2 - projection * a[i]);
  const e = standardize(residual);
  if (!e) {
    return { a, b: a.map((v) => (r < 0 ? -v : v)) };
  }
  const k = Math.sqrt(Math.max(0, 1 - r * r));
  return { a, b: a.map((v, i) => r * v + k * e[i]) };
}

export interface PairParams {
  meanX: number;
  sdX: number;
  meanY: number;
  sdY: number;
  /** 取整的小数位；省略表示不取整 */
  decimals?: number;
  /** 数值下限（例如销量、产量不能为负） */
  min?: number;
  max?: number;
}

/** 生成 n 对数据：X~(meanX, sdX)，Y~(meanY, sdY)，两列的样本相关系数等于 rho（取整、截断之前） */
export function generatePairs(n: number, rho: number, params: PairParams, seed: number): { xs: number[]; ys: number[] } {
  const { a, b } = correlatedStandardPair(n, rho, seed);
  const lo = params.min ?? -Infinity;
  const hi = params.max ?? Infinity;
  const shape = (v: number) => {
    const raw = params.decimals === undefined ? v : roundTo(v, params.decimals);
    return clamp(raw, lo, hi);
  };
  return {
    xs: a.map((z) => shape(params.meanX + params.sdX * z)),
    ys: b.map((z) => shape(params.meanY + params.sdY * z)),
  };
}

export type SalesPattern = "positive" | "negative" | "none";

/** 第 48 课：饮料 X（瓶）、零食 Y（包）每天销量。三种模式对应目标相关系数 +0.9、−0.9、0。 */
export const SALES_TARGET_RHO: Record<SalesPattern, number> = { positive: 0.9, negative: -0.9, none: 0 };

export function generateSalesData(pattern: SalesPattern, n: number, seed: number): { xs: number[]; ys: number[] } {
  return generatePairs(n, SALES_TARGET_RHO[pattern], { meanX: 17, sdX: 5, meanY: 19, sdY: 5, decimals: 0, min: 0, max: 500 }, seed);
}

export type ProductionPreset = "strongPositive" | "weakPositive" | "strongNegative" | "nearZero";

/** 第 49 课四种预设的“目标相关系数”。页面显示的相关系数永远由生成后的数据重新计算，不使用这里的数字。 */
export const PRODUCTION_TARGET_RHO: Record<ProductionPreset, number> = {
  strongPositive: 0.95,
  weakPositive: 0.4,
  strongNegative: -0.92,
  nearZero: 0,
};

/** 第 49 课：设备 A 每天加工零件数（件）、设备 B 每天检测零件数（件） */
export function generateProductionData(preset: ProductionPreset, n: number, seed: number): { xs: number[]; ys: number[] } {
  return generatePairs(n, PRODUCTION_TARGET_RHO[preset], { meanX: 500, sdX: 40, meanY: 480, sdY: 30, decimals: 0, min: 0, max: 5000 }, seed);
}

/**
 * 第 49 课“第三变量”演示：每天的工作时间 T（小时）同时影响两台设备的产量，
 * A = 50·T + 噪声，B = 45·T + 噪声，两个噪声互相独立。A 与 B 之间没有任何直接影响。
 */
export function generateConfounded(n: number, noise: number, seed: number): { hours: number[]; a: number[]; b: number[] } {
  const count = Math.max(0, Math.floor(safe(n)));
  const rng = createRng(seed);
  const hours = Array.from({ length: count }, () => roundTo(4 + Math.round(rng() * 16) / 2, 1));
  const centered = hours.map((t) => t - mean(hours));
  // 两列噪声都与工作时间、彼此之间样本协方差为 0：A、B 之间没有任何“直接联系”，只有工作时间这条共同原因
  const ea = residualAgainst(standardNormals(count, (seed ^ 0x1234567) >>> 0), [centered]);
  const eb = residualAgainst(standardNormals(count, (seed ^ 0x7654321) >>> 0), [centered, ea]);
  const level = Math.max(0, safe(noise));
  return {
    hours,
    a: hours.map((t, i) => 50 * t + level * ea[i]),
    b: hours.map((t, i) => 45 * t + level * eb[i]),
  };
}

/** 扣除 raw 中与 basis（两两正交的向量）线性相关的部分，再标准化；无法标准化时返回全 0 */
function residualAgainst(raw: readonly number[], basis: readonly (readonly number[])[]): number[] {
  const mu = mean(raw);
  const v = raw.map((x) => x - mu);
  for (const b of basis) {
    const norm = b.reduce((s, x) => s + x * x, 0);
    if (norm > SPREAD_EPSILON) {
      const coef = v.reduce((s, x, i) => s + x * b[i], 0) / norm;
      for (let i = 0; i < v.length; i += 1) {
        v[i] -= coef * b[i];
      }
    }
  }
  return standardize(v) ?? v.map(() => 0);
}

/** 一个直方图的组数（Sturges 公式的简化：√n，限制在 8~30） */
export function binCountFor(n: number): number {
  return clamp(Math.round(Math.sqrt(Math.max(1, n))), 8, 30);
}

/* ------------------------------------------------------------------ */
/* 第 46 课：商店两种商品的每日收益模拟                                     */
/* ------------------------------------------------------------------ */

export type Dependence = "independent" | "same" | "opposite";

export interface ShopParams {
  /** 每件商品平均收益（元/件） */
  meanA: number;
  meanB: number;
  /** 每件商品收益的变化范围 ±（元/件）：每件收益在 [均值−范围, 均值+范围] 内均匀变化 */
  spreadA: number;
  spreadB: number;
  /** 每天销售数量（件/天） */
  qtyA: number;
  qtyB: number;
  /** 每天固定运营成本（元/天） */
  fixedCost: number;
}

export interface ShopTheory {
  expectA: number;
  expectB: number;
  expectTotal: number;
  expectNet: number;
  /** 一天内 A、B 总收益的方差（单件均匀分布：Var=范围²/3，件与件之间独立） */
  varA: number;
  varB: number;
}

/** 理论值：E(X)=件数×每件平均收益，E(Z)=E(X)+E(Y)，净收益期望 = E(Z) − 固定成本 */
export function shopTheory(p: ShopParams): ShopTheory {
  const expectA = p.qtyA * p.meanA;
  const expectB = p.qtyB * p.meanB;
  return {
    expectA,
    expectB,
    expectTotal: expectA + expectB,
    expectNet: expectA + expectB - p.fixedCost,
    varA: (p.qtyA * p.spreadA * p.spreadA) / 3,
    varB: (p.qtyB * p.spreadB * p.spreadB) / 3,
  };
}

export interface ShopDay {
  day: number;
  /** 商品 A 当天总收益 X（元） */
  x: number;
  /** 商品 B 当天总收益 Y（元） */
  y: number;
  /** 两种商品总收益 Z=X+Y（元） */
  z: number;
}

/**
 * 模拟 days 天的收益。第 k 件商品的收益 = 均值 + 范围×(2u−1)，u 为 [0,1) 的均匀随机数。
 * independent：A、B 各用各的随机数（相互独立）；
 * same：B 的第 k 件与 A 的第 k 件使用同一个 u（同涨同跌，正相关）；
 * opposite：B 使用 1−u（此消彼长，负相关）。
 * 无论哪种依赖关系，总收益的期望都等于 E(X)+E(Y)——这正是期望线性性质不要求独立的含义。
 */
export function simulateShop(p: ShopParams, days: number, dependence: Dependence, seed: number): ShopDay[] {
  const rng = createRng(seed);
  const rows: ShopDay[] = [];
  const nDays = Math.max(0, Math.floor(safe(days)));
  const qa = Math.max(0, Math.floor(safe(p.qtyA)));
  const qb = Math.max(0, Math.floor(safe(p.qtyB)));
  for (let d = 1; d <= nDays; d += 1) {
    const ua = Array.from({ length: qa }, () => rng());
    const ub = Array.from({ length: qb }, (_, k) => {
      const free = rng();
      if (dependence === "independent" || k >= qa) {
        return free;
      }
      return dependence === "same" ? ua[k] : 1 - ua[k];
    });
    const x = ua.reduce((s, u) => s + p.meanA + p.spreadA * (2 * u - 1), 0);
    const y = ub.reduce((s, u) => s + p.meanB + p.spreadB * (2 * u - 1), 0);
    rows.push({ day: d, x, y, z: x + y });
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* 第 50 课：生产方案评估                                                 */
/* ------------------------------------------------------------------ */

export interface PlanParams {
  name: string;
  /** 每台设备每小时平均产量（件/小时） */
  meanPerHour: number;
  /** 每台设备每小时产量的标准差（件/小时） */
  sdPerHour: number;
  /** 设备运行时间（小时） */
  hours: number;
  /** 单位生产成本（元/件） */
  unitCost: number;
  /** 产品合格率（0~1） */
  passRate: number;
  /** 两台设备每小时产量之间的相关系数 */
  rho: number;
}

export interface PlanResult {
  /** 预计总产量 E(T)（件） */
  expectedOutput: number;
  /** 合格品数量的期望（件） */
  expectedGood: number;
  /** 总生产成本（元） */
  totalCost: number;
  /** 预计总收益（合格品销售收入，元） */
  revenue: number;
  /** 净收益期望（元） */
  netProfit: number;
  /** 单台设备每小时产量方差（件²） */
  varDevice: number;
  /** 两台设备的协方差 Cov(X1,X2)=ρσ²（件²） */
  covariance: number;
  /** 两台设备每小时合并产量的方差：Var(X1+X2)=Var(X1)+Var(X2)+2Cov（件²） */
  varHourCombined: number;
  /** 若“忽略协方差”直接相加得到的错误值：Var(X1)+Var(X2)（件²） */
  varHourNaive: number;
  /** 运行时间内总产量的方差 Var(T)（件²），各小时之间视为相互独立 */
  varTotal: number;
  /** 总产量的标准差 σ(T)（件） */
  sdTotal: number;
  /** 变异系数 σ(T)/E(T)：相对波动，无量纲 */
  cv: number;
  /** 每件产品的期望净利润（元/件）= 售价×合格率 − 单位成本 */
  marginPerUnit: number;
  /** 净收益的标准差（元），只考虑产量波动 */
  netSd: number;
}

/** 评估一个方案：两台设备共同工作。合格率按“期望合格比例”处理（不另算合格数的随机波动）。 */
export function evaluatePlan(plan: PlanParams, price: number): PlanResult {
  const devices = 2;
  const sd = Math.max(0, safe(plan.sdPerHour));
  const varDevice = sd * sd;
  const covariance = covarianceFromCorrelation(plan.rho, sd, sd);
  const varHourCombined = calculateCombinedVariance(varDevice, varDevice, covariance);
  const hours = Math.max(0, safe(plan.hours));
  const expectedOutput = devices * safe(plan.meanPerHour) * hours;
  const varTotal = Math.max(0, hours * varHourCombined);
  const sdTotal = Math.sqrt(varTotal);
  const expectedGood = expectedOutput * clamp(plan.passRate, 0, 1);
  const totalCost = expectedOutput * safe(plan.unitCost);
  const revenue = expectedGood * safe(price);
  const marginPerUnit = safe(price) * clamp(plan.passRate, 0, 1) - safe(plan.unitCost);
  return {
    expectedOutput,
    expectedGood,
    totalCost,
    revenue,
    netProfit: revenue - totalCost,
    varDevice,
    covariance,
    varHourCombined,
    varHourNaive: 2 * varDevice,
    varTotal,
    sdTotal,
    cv: expectedOutput > 0 ? sdTotal / expectedOutput : 0,
    marginPerUnit,
    netSd: Math.abs(marginPerUnit) * sdTotal,
  };
}

export type Goal = "output" | "stability" | "profit" | "cost";

export const GOAL_LABEL: Record<Goal, string> = {
  output: "优先追求产量",
  stability: "优先追求稳定",
  profit: "优先追求收益",
  cost: "优先控制成本",
};

export interface GoalWeights {
  output: number;
  stability: number;
  profit: number;
  cost: number;
}

/** 公开的权重：所选目标占 70%，其余三项各占 10%，合计 100% */
export const FOCUS_WEIGHT = 0.7;
export const OTHER_WEIGHT = 0.1;

export function goalWeights(goal: Goal): GoalWeights {
  const w: GoalWeights = { output: OTHER_WEIGHT, stability: OTHER_WEIGHT, profit: OTHER_WEIGHT, cost: OTHER_WEIGHT };
  w[goal] = FOCUS_WEIGHT;
  return w;
}

/** 把一组数字缩放到 0~1：higherIsBetter 为 true 时最大值得 1，否则最小值得 1；全部相等时都得 1 */
export function minMaxScores(values: readonly number[], higherIsBetter: boolean): number[] {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (!(hi - lo > 1e-12)) {
    return values.map(() => 1);
  }
  return values.map((v) => (higherIsBetter ? (v - lo) / (hi - lo) : (hi - v) / (hi - lo)));
}

export interface PlanScore {
  output: number;
  stability: number;
  profit: number;
  cost: number;
  /** 加权总分 = Σ 权重 × 各项得分 */
  total: number;
}

/**
 * 综合评分：四项指标各自做 min–max 归一化（0~1），再按目标权重加权。
 * - 产量：预计总产量 E(T)，越高越好
 * - 稳定：变异系数 σ(T)/E(T)，越低越好
 * - 收益：净收益期望，越高越好
 * - 成本：总生产成本，越低越好
 */
export function scorePlans(results: readonly PlanResult[], goal: Goal): { scores: PlanScore[]; order: number[]; weights: GoalWeights } {
  const weights = goalWeights(goal);
  const output = minMaxScores(results.map((r) => r.expectedOutput), true);
  const stability = minMaxScores(results.map((r) => r.cv), false);
  const profit = minMaxScores(results.map((r) => r.netProfit), true);
  const cost = minMaxScores(results.map((r) => r.totalCost), false);
  const scores: PlanScore[] = results.map((_, i) => ({
    output: output[i],
    stability: stability[i],
    profit: profit[i],
    cost: cost[i],
    total: weights.output * output[i] + weights.stability * stability[i] + weights.profit * profit[i] + weights.cost * cost[i],
  }));
  const order = scores
    .map((_, i) => i)
    .sort((a, b) => scores[b].total - scores[a].total || a - b);
  return { scores, order, weights };
}

/** 找出某个指标上的最优方案（并列时取靠前的） */
export function bestIndex(values: readonly number[], higherIsBetter: boolean): number {
  let best = 0;
  values.forEach((v, i) => {
    if (higherIsBetter ? v > values[best] + 1e-9 : v < values[best] - 1e-9) {
      best = i;
    }
  });
  return best;
}

/** 课程默认的三个方案（第 50 课实验与练习共用） */
export const DEFAULT_PRICE = 40;

export const DEFAULT_PLANS: PlanParams[] = [
  { name: "方案 A", meanPerHour: 120, sdPerHour: 30, hours: 8, unitCost: 20, passRate: 0.92, rho: 0.6 },
  { name: "方案 B", meanPerHour: 105, sdPerHour: 12, hours: 8, unitCost: 16, passRate: 0.97, rho: 0.3 },
  { name: "方案 C", meanPerHour: 90, sdPerHour: 5, hours: 8, unitCost: 15, passRate: 0.985, rho: 0.1 },
];

/** 正态分布密度（用于画总产量的近似分布曲线） */
export function gaussian(x: number, mu: number, sigma: number): number {
  const s = Math.max(1e-9, safe(sigma, 1));
  const z = (x - mu) / s;
  return safe(Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI)));
}
