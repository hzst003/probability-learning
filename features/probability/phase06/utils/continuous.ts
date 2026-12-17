/**
 * 第 31—35 课共用的连续型分布计算与随机模拟工具。
 * 所有函数都是纯函数，且对任何输入都返回有限数字（不出现 NaN / Infinity）。
 * 随机数发生器 `rng` 由调用方传入；只能在事件处理函数里使用 Math.random，
 * 渲染期间请使用 `createSeededRng` 生成的确定性随机数（Next.js prerender 约束）。
 */
import { sampleStandardNormal } from "../../phase04/utils/random";

export type Rng = () => number;
export { sampleStandardNormal };

/* ------------------------------------------------------------------ */
/* 基础工具                                                             */
/* ------------------------------------------------------------------ */

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

/** 非有限数一律换成 fallback */
export function safe(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

/** 确定性随机数（mulberry32），用于首屏渲染时的初始样本 */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 显示数字：非有限数显示为“—” */
export function fnum(value: number, digits = 4): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  const rounded = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value;
  return rounded.toFixed(digits);
}

export function fpct(value: number, digits = 2): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return `${(value * 100).toFixed(digits)}%`;
}

/* ------------------------------------------------------------------ */
/* 数值积分                                                             */
/* ------------------------------------------------------------------ */

/** 默认的 Simpson 分段数（必须为偶数）：对光滑密度，误差远小于 1e-9 */
export const SIMPSON_SEGMENTS = 2000;

/**
 * 复合 Simpson 数值积分 ∫_a^b f(x) dx。
 * 要求 a ≤ b（否则返回 0）；被积函数返回非有限数时按 0 处理。
 */
export function simpson(f: (x: number) => number, a: number, b: number, segments = SIMPSON_SEGMENTS): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) {
    return 0;
  }
  const n = Math.max(2, Math.round(segments / 2) * 2);
  const h = (b - a) / n;
  const g = (x: number) => safe(f(x));
  let sum = g(a) + g(b);
  for (let i = 1; i < n; i += 1) {
    sum += g(a + i * h) * (i % 2 === 0 ? 2 : 4);
  }
  return (sum * h) / 3;
}

/** 在 [lo, hi] 上等距取 n+1 个点：用于画曲线 */
export function sampleCurve(f: (x: number) => number, lo: number, hi: number, n = 200): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const steps = Math.max(1, Math.round(n));
  for (let i = 0; i <= steps; i += 1) {
    const x = lo + ((hi - lo) * i) / steps;
    points.push({ x, y: safe(f(x)) });
  }
  return points;
}

/* ------------------------------------------------------------------ */
/* erf / 钟形（正态形状）密度——仅作为第 32 课的“预告”                      */
/* ------------------------------------------------------------------ */

/** 误差函数 erf(x)：|x|≤4 用泰勒级数，更远处用渐近展开（精度优于 1e-9） */
export function erf(x: number): number {
  if (!Number.isFinite(x)) {
    return x > 0 ? 1 : x < 0 ? -1 : 0;
  }
  const ax = Math.abs(x);
  const sign = x < 0 ? -1 : 1;
  if (ax <= 4) {
    let term = ax;
    let sum = ax;
    for (let n = 1; n < 120; n += 1) {
      term *= (-ax * ax) / n;
      const add = term / (2 * n + 1);
      sum += add;
      if (Math.abs(add) < 1e-17) {
        break;
      }
    }
    return sign * clamp((2 / Math.sqrt(Math.PI)) * sum, 0, 1);
  }
  const x2 = ax * ax;
  const erfc =
    (Math.exp(-x2) / (ax * Math.sqrt(Math.PI))) * (1 - 1 / (2 * x2) + 3 / (4 * x2 * x2) - 15 / (8 * x2 * x2 * x2));
  return sign * clamp(1 - erfc, 0, 1);
}

/* ------------------------------------------------------------------ */
/* 均匀分布 U(a, b)                                                     */
/* ------------------------------------------------------------------ */

export const MIN_UNIFORM_WIDTH = 0.1;

/** 保证 a、b 有限且 b ≥ a + 0.1 */
export function sanitizeUniform(a: number, b: number): { a: number; b: number } {
  const safeA = safe(a, 0);
  const safeB = safe(b, safeA + 1);
  return { a: safeA, b: safeB < safeA + MIN_UNIFORM_WIDTH ? safeA + MIN_UNIFORM_WIDTH : safeB };
}

export function uniformPdf(a: number, b: number, x: number): number {
  const p = sanitizeUniform(a, b);
  return x >= p.a && x <= p.b ? 1 / (p.b - p.a) : 0;
}

export function uniformCdf(a: number, b: number, x: number): number {
  const p = sanitizeUniform(a, b);
  if (!Number.isFinite(x)) {
    return x > 0 ? 1 : 0;
  }
  return clamp01((x - p.a) / (p.b - p.a));
}

/** P(c ≤ X ≤ d) = (d−c)/(b−a)，区间会先裁剪到 [a, b] */
export function uniformProb(a: number, b: number, c: number, d: number): number {
  return clamp01(uniformCdf(a, b, Math.max(c, d)) - uniformCdf(a, b, Math.min(c, d)));
}

export function uniformMean(a: number, b: number): number {
  const p = sanitizeUniform(a, b);
  return (p.a + p.b) / 2;
}

export function uniformVariance(a: number, b: number): number {
  const p = sanitizeUniform(a, b);
  return ((p.b - p.a) * (p.b - p.a)) / 12;
}

export function sampleUniform(a: number, b: number, rng: Rng = Math.random): number {
  const p = sanitizeUniform(a, b);
  return p.a + (p.b - p.a) * rng();
}

/* ------------------------------------------------------------------ */
/* 指数分布 Exp(λ)                                                       */
/* ------------------------------------------------------------------ */

export const MIN_RATE = 0.05;
export const MAX_RATE = 10;

export function sanitizeRate(lambda: number): number {
  return clamp(safe(lambda, 0.5), MIN_RATE, MAX_RATE);
}

export function expPdf(lambda: number, x: number): number {
  const l = sanitizeRate(lambda);
  if (!Number.isFinite(x) || x < 0) {
    return 0;
  }
  return l * Math.exp(-l * x);
}

/** F(x) = P(X ≤ x) = 1 − e^{−λx}（x<0 时为 0） */
export function expCdf(lambda: number, x: number): number {
  const l = sanitizeRate(lambda);
  if (Number.isNaN(x) || x <= 0) {
    return 0;
  }
  if (!Number.isFinite(x)) {
    return 1;
  }
  // -expm1(-t) 在 t 很小时比 1 - exp(-t) 更精确
  return clamp01(-Math.expm1(-l * x));
}

/** P(X > x) = e^{−λx}（x<0 时为 1） */
export function expSurvival(lambda: number, x: number): number {
  const l = sanitizeRate(lambda);
  if (Number.isNaN(x) || x <= 0) {
    return 1;
  }
  if (!Number.isFinite(x)) {
    return 0;
  }
  return clamp01(Math.exp(-l * x));
}

export function expProb(lambda: number, c: number, d: number): number {
  return clamp01(expCdf(lambda, Math.max(c, d)) - expCdf(lambda, Math.min(c, d)));
}

export function expMean(lambda: number): number {
  return 1 / sanitizeRate(lambda);
}

export function expVariance(lambda: number): number {
  const l = sanitizeRate(lambda);
  return 1 / (l * l);
}

/** 分位数：使 F(x)=p 的 x（p 限制在 [0, 0.999999999]） */
export function expQuantile(lambda: number, p: number): number {
  const l = sanitizeRate(lambda);
  return -Math.log(1 - clamp(p, 0, 0.999999999)) / l;
}

/**
 * 条件概率 P(X > s+t | X > s)，按定义 P(X>s+t)/P(X>s) 在对数域计算，
 * 即使 s 很大（生存概率下溢）也不会出现 0/0。
 */
export function expConditionalSurvival(lambda: number, s: number, t: number): number {
  const l = sanitizeRate(lambda);
  const ss = Math.max(0, safe(s));
  const tt = Math.max(0, safe(t));
  // ln P(X>s+t) − ln P(X>s) = −λ(s+t) − (−λs)
  return clamp01(Math.exp(-l * (ss + tt) + l * ss));
}

/** 逆变换采样：X = −ln(1−U)/λ，U 取自 [0,1)，所以 1−U ∈ (0,1]，永远不会 log(0) */
export function sampleExponential(lambda: number, rng: Rng = Math.random): number {
  const l = sanitizeRate(lambda);
  return -Math.log(1 - clamp(rng(), 0, 0.999999999999)) / l;
}

/* ------------------------------------------------------------------ */
/* 钟形（正态形状）：只用于“预告”，不展开推导                              */
/* ------------------------------------------------------------------ */

export function sanitizeSigma(sigma: number): number {
  return clamp(safe(sigma, 1), 0.01, 10000);
}

export function bellPdf(mu: number, sigma: number, x: number): number {
  const s = sanitizeSigma(sigma);
  if (!Number.isFinite(x)) {
    return 0;
  }
  const z = (x - safe(mu)) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

export function bellCdf(mu: number, sigma: number, x: number): number {
  const s = sanitizeSigma(sigma);
  if (Number.isNaN(x)) {
    return 0;
  }
  if (!Number.isFinite(x)) {
    return x > 0 ? 1 : 0;
  }
  return clamp01(0.5 * (1 + erf((x - safe(mu)) / (s * Math.SQRT2))));
}

/* ------------------------------------------------------------------ */
/* 通用密度模型：供第 32、33 课的图形与计算器使用                          */
/* ------------------------------------------------------------------ */

export type DensitySpec =
  | { kind: "uniform"; a: number; b: number }
  | { kind: "bell"; mu: number; sigma: number }
  | { kind: "exponential"; lambda: number };

export interface DensityModel {
  kind: DensitySpec["kind"];
  /** 例如 U(0, 10) */
  name: string;
  pdf: (x: number) => number;
  /** 闭式分布函数，用来与数值积分互相校验 */
  cdf: (x: number) => number;
  /** 画图窗口 */
  view: [number, number];
  /** 密度不为 0 的范围（积分只需要覆盖这个范围；对钟形和指数取到尾部可忽略处） */
  support: [number, number];
  /** 密度最大值 */
  peak: number;
  mean: number;
  variance: number;
}

function trim(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

export function makeDensity(spec: DensitySpec): DensityModel {
  if (spec.kind === "uniform") {
    const { a, b } = sanitizeUniform(spec.a, spec.b);
    const w = b - a;
    return {
      kind: "uniform",
      name: `U(${trim(a)}, ${trim(b)})`,
      pdf: (x) => uniformPdf(a, b, x),
      cdf: (x) => uniformCdf(a, b, x),
      view: [a - 0.2 * w, b + 0.2 * w],
      support: [a, b],
      peak: 1 / w,
      mean: (a + b) / 2,
      variance: (w * w) / 12,
    };
  }
  if (spec.kind === "bell") {
    const mu = safe(spec.mu);
    const sigma = sanitizeSigma(spec.sigma);
    return {
      kind: "bell",
      name: `钟形密度（μ=${trim(mu)}，σ=${trim(sigma)}）`,
      pdf: (x) => bellPdf(mu, sigma, x),
      cdf: (x) => bellCdf(mu, sigma, x),
      view: [mu - 4 * sigma, mu + 4 * sigma],
      support: [mu - 9 * sigma, mu + 9 * sigma],
      peak: 1 / (sigma * Math.sqrt(2 * Math.PI)),
      mean: mu,
      variance: sigma * sigma,
    };
  }
  const lambda = sanitizeRate(spec.lambda);
  const mean = 1 / lambda;
  return {
    kind: "exponential",
    name: `Exp(${trim(lambda)})`,
    pdf: (x) => expPdf(lambda, x),
    cdf: (x) => expCdf(lambda, x),
    view: [-0.3 * mean, 5 * mean],
    support: [0, 45 * mean],
    peak: lambda,
    mean,
    variance: mean * mean,
  };
}

/** 曲线下总面积（数值积分）：对合法密度应当等于 1 */
export function totalArea(model: DensityModel): number {
  return simpson(model.pdf, model.support[0], model.support[1], 6000);
}

/** ∫_c^d f(x)dx（数值积分，先把区间裁剪到密度的支撑范围，结果限制在 [0, 1]） */
export function areaBetween(model: DensityModel, c: number, d: number): number {
  const lo = Math.max(Math.min(c, d), model.support[0]);
  const hi = Math.min(Math.max(c, d), model.support[1]);
  if (!(hi > lo)) {
    return 0;
  }
  return clamp01(simpson(model.pdf, lo, hi, SIMPSON_SEGMENTS));
}

/** 用闭式分布函数计算 P(c ≤ X ≤ d)，供对照 */
export function exactBetween(model: DensityModel, c: number, d: number): number {
  return clamp01(model.cdf(Math.max(c, d)) - model.cdf(Math.min(c, d)));
}

/* ------------------------------------------------------------------ */
/* 样本统计与直方图                                                      */
/* ------------------------------------------------------------------ */

export interface SampleSummary {
  count: number;
  min: number;
  max: number;
  mean: number;
  /** 总体方差（除以 n） */
  variance: number;
}

export function summarize(values: readonly number[]): SampleSummary {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length === 0) {
    return { count: 0, min: 0, max: 0, mean: 0, variance: 0 };
  }
  let min = clean[0];
  let max = clean[0];
  let sum = 0;
  for (const v of clean) {
    min = Math.min(min, v);
    max = Math.max(max, v);
    sum += v;
  }
  const mean = sum / clean.length;
  const variance = clean.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / clean.length;
  return { count: clean.length, min, max, mean, variance };
}

/** 落在 [lo, hi]（含端点）内的个数 */
export function countInRange(values: readonly number[], lo: number, hi: number): number {
  const low = Math.min(lo, hi);
  const high = Math.max(lo, hi);
  return values.filter((v) => v >= low && v <= high).length;
}

export interface HistogramBin {
  lo: number;
  hi: number;
  center: number;
  count: number;
  /** 频率密度 = 频数 / (样本数 × 组距)，所有柱子面积之和为 1，可以直接与密度曲线比较 */
  density: number;
}

/** 等宽直方图：区间 [lo, hi]，最后一组包含右端点；区间之外的样本忽略 */
export function histogram(values: readonly number[], lo: number, hi: number, bins: number): HistogramBin[] {
  const binCount = Math.max(1, Math.round(bins));
  const width = (hi - lo) / binCount;
  const result: HistogramBin[] = Array.from({ length: binCount }, (_, i) => ({
    lo: lo + i * width,
    hi: lo + (i + 1) * width,
    center: lo + (i + 0.5) * width,
    count: 0,
    density: 0,
  }));
  if (!(width > 0)) {
    return result;
  }
  let total = 0;
  for (const v of values) {
    if (!Number.isFinite(v) || v < lo || v > hi) {
      continue;
    }
    const index = Math.min(binCount - 1, Math.floor((v - lo) / width));
    result[index].count += 1;
    total += 1;
  }
  if (total > 0) {
    for (const bin of result) {
      bin.density = bin.count / (total * width);
    }
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* 产品重量（第 31 课）                                                   */
/* ------------------------------------------------------------------ */

export const STANDARD_WEIGHT = 500;

/**
 * 在标准重量 ±halfRange 克内生成一件产品的重量：
 * 大部分产品靠近标准重量（标准差 = halfRange/3，超出范围的重新抽取）。
 */
export function sampleWeight(center: number, halfRange: number, rng: Rng = Math.random): number {
  const r = clamp(safe(halfRange, 1), 0.01, 100);
  const sd = r / 3;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const value = center + sd * sampleStandardNormal(rng);
    if (Math.abs(value - center) <= r) {
      return value;
    }
  }
  return center + (2 * rng() - 1) * r;
}

export function generateWeights(count: number, center: number, halfRange: number, rng: Rng = Math.random): number[] {
  const n = clamp(Math.round(safe(count, 0)), 0, 100000);
  return Array.from({ length: n }, () => sampleWeight(center, halfRange, rng));
}
