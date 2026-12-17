/**
 * 第 36—40 课共用的正态分布计算工具。
 *
 * - 分布函数 Φ(z) 基于误差函数互补函数 erfc：
 *   |x|<2 用“全正项级数” erf(x)=2/√π·e^{-x²}·Σ 2ⁿx^{2n+1}/(2n+1)!!（没有相消误差），
 *   |x|≥2 用连分式 erfc(x)=e^{-x²}/√π · 1/(x+(1/2)/(x+1/(x+(3/2)/(x+…))))，
 *   绝对误差约 1e-16，左右尾部都有很高的相对精度。
 * - 逆分布函数 Φ⁻¹(p)：Acklam 有理逼近 + 三次 Halley 迭代修正，p 只接受开区间 (0, 1)。
 * - 所有函数对任何输入都返回有限数字（不出现 NaN / Infinity）；σ 必须大于 0，非法 σ 会被修正为最小值。
 */
import type { DensityModel } from "../../phase06/utils/continuous";
import { clamp, clamp01, safe, sampleStandardNormal, type Rng } from "../../phase06/utils/continuous";

export type { Rng };
export {
  clamp,
  clamp01,
  safe,
  createSeededRng,
  fnum,
  fpct,
  histogram,
  summarize,
  countInRange,
  sampleUniform,
  sampleExponential,
  sanitizeUniform,
  sanitizeRate,
  uniformPdf,
  uniformCdf,
  uniformMean,
  uniformVariance,
  expPdf,
  expCdf,
  expMean,
  expVariance,
  simpson,
} from "../../phase06/utils/continuous";
export { sampleStandardNormal };

/* ------------------------------------------------------------------ */
/* 参数保护                                                             */
/* ------------------------------------------------------------------ */

/** σ 必须大于 0；内部使用的下限（界面滑块的下限更大） */
export const MIN_SIGMA = 1e-6;
export const MAX_SIGMA = 1e9;

export function isValidSigma(sigma: number): boolean {
  return Number.isFinite(sigma) && sigma > 0;
}

/** 把 σ 修正为有限的正数 */
export function sanitizeSigma(sigma: number): number {
  return clamp(safe(sigma, 1), MIN_SIGMA, MAX_SIGMA);
}

/* ------------------------------------------------------------------ */
/* erfc 与标准正态分布函数                                               */
/* ------------------------------------------------------------------ */

const SQRT_PI = Math.sqrt(Math.PI);
const SQRT2 = Math.SQRT2;
const SQRT_2PI = Math.sqrt(2 * Math.PI);

/** erf(x)，x≥0，全正项级数 */
function erfSeries(x: number): number {
  if (x === 0) {
    return 0;
  }
  const x2 = x * x;
  let term = x;
  let sum = x;
  for (let n = 1; n < 400; n += 1) {
    term *= (2 * x2) / (2 * n + 1);
    sum += term;
    if (term < sum * 1e-17) {
      break;
    }
  }
  return ((2 / SQRT_PI) * Math.exp(-x2) * sum);
}

/** erfc(x)，x≥2，连分式（自下而上求值） */
function erfcContinuedFraction(x: number): number {
  let f = x;
  for (let k = 120; k >= 1; k -= 1) {
    f = x + k / 2 / f;
  }
  return Math.exp(-x * x) / (SQRT_PI * f);
}

/** 互补误差函数 erfc(x)=1−erf(x)，对 x 的正负两个方向都保持高精度 */
export function erfc(x: number): number {
  if (Number.isNaN(x)) {
    return 1;
  }
  if (x === Infinity) {
    return 0;
  }
  if (x === -Infinity) {
    return 2;
  }
  if (x < 0) {
    return 2 - erfc(-x);
  }
  if (x > 27) {
    return 0;
  }
  if (x < 2) {
    return clamp(1 - erfSeries(x), 0, 1);
  }
  return clamp(erfcContinuedFraction(x), 0, 1);
}

export function erfN(x: number): number {
  if (Number.isNaN(x)) {
    return 0;
  }
  if (x < 0) {
    return -erfN(-x);
  }
  if (x < 2) {
    return clamp(erfSeries(x), 0, 1);
  }
  return clamp(1 - erfc(x), 0, 1);
}

/** 标准正态密度 φ(z) */
export function standardPdf(z: number): number {
  if (!Number.isFinite(z)) {
    return 0;
  }
  return Math.exp(-0.5 * z * z) / SQRT_2PI;
}

/** 标准正态分布函数 Φ(z)=P(Z≤z) */
export function standardCdf(z: number): number {
  if (Number.isNaN(z)) {
    return 0;
  }
  if (z === Infinity) {
    return 1;
  }
  if (z === -Infinity) {
    return 0;
  }
  return clamp01(0.5 * erfc(-z / SQRT2));
}

/** 右尾 P(Z>z)=1−Φ(z)=Φ(−z)，z 很大时仍保持相对精度 */
export function standardUpperTail(z: number): number {
  return standardCdf(-z);
}

/* ------------------------------------------------------------------ */
/* 一般正态分布 N(μ, σ²)                                                */
/* ------------------------------------------------------------------ */

/** 标准分数 Z=(X−μ)/σ */
export function zScore(x: number, mu: number, sigma: number): number {
  return safe((safe(x) - safe(mu)) / sanitizeSigma(sigma));
}

export function normalPdf(x: number, mu: number, sigma: number): number {
  const s = sanitizeSigma(sigma);
  return safe(standardPdf(zScore(x, mu, s)) / s);
}

export function normalCdf(x: number, mu: number, sigma: number): number {
  if (x === Infinity) {
    return 1;
  }
  if (x === -Infinity || Number.isNaN(x)) {
    return 0;
  }
  return standardCdf(zScore(x, mu, sigma));
}

/**
 * 区间概率 P(lo ≤ X ≤ hi)；lo>hi 会自动交换。
 * 区间在均值右侧时用右尾之差，避免两个接近 1 的数相减。
 */
export function normalIntervalProb(mu: number, sigma: number, lo: number, hi: number): number {
  const a = Math.min(lo, hi);
  const b = Math.max(lo, hi);
  const za = a === -Infinity ? -Infinity : zScore(a, mu, sigma);
  const zb = b === Infinity ? Infinity : zScore(b, mu, sigma);
  if (Number.isNaN(za) || Number.isNaN(zb)) {
    return 0;
  }
  if (za > 0) {
    return clamp01(standardUpperTail(za) - standardUpperTail(zb));
  }
  return clamp01(standardCdf(zb) - standardCdf(za));
}

/** P(X<x) = P(X≤x)：连续型随机变量，等号不影响概率 */
export function normalLowerTail(mu: number, sigma: number, x: number): number {
  return normalCdf(x, mu, sigma);
}

export function normalUpperTail(mu: number, sigma: number, x: number): number {
  if (x === Infinity || Number.isNaN(x)) {
    return 0;
  }
  if (x === -Infinity) {
    return 1;
  }
  return standardUpperTail(zScore(x, mu, sigma));
}

/** μ±kσ 之内的概率 = erf(k/√2) */
export function centralMass(k: number): number {
  const kk = Math.abs(safe(k));
  return clamp01(erfN(kk / SQRT2));
}

/* ------------------------------------------------------------------ */
/* 逆分布函数（分位数）                                                   */
/* ------------------------------------------------------------------ */

const ACK_A = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
const ACK_B = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
const ACK_C = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
const ACK_D = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];

function acklam(p: number): number {
  const low = 0.02425;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((ACK_C[0] * q + ACK_C[1]) * q + ACK_C[2]) * q + ACK_C[3]) * q + ACK_C[4]) * q + ACK_C[5]) /
      ((((ACK_D[0] * q + ACK_D[1]) * q + ACK_D[2]) * q + ACK_D[3]) * q + 1)
    );
  }
  if (p > 1 - low) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return (
      -(((((ACK_C[0] * q + ACK_C[1]) * q + ACK_C[2]) * q + ACK_C[3]) * q + ACK_C[4]) * q + ACK_C[5]) /
      ((((ACK_D[0] * q + ACK_D[1]) * q + ACK_D[2]) * q + ACK_D[3]) * q + 1)
    );
  }
  const q = p - 0.5;
  const r = q * q;
  return (
    ((((((ACK_A[0] * r + ACK_A[1]) * r + ACK_A[2]) * r + ACK_A[3]) * r + ACK_A[4]) * r + ACK_A[5]) * q) /
    (((((ACK_B[0] * r + ACK_B[1]) * r + ACK_B[2]) * r + ACK_B[3]) * r + ACK_B[4]) * r + 1)
  );
}

/** p 是否是合法的累计概率：必须严格大于 0、严格小于 1 */
export function isValidProbability(p: number): boolean {
  return Number.isFinite(p) && p > 0 && p < 1;
}

/**
 * 标准正态分布的分位数 z_p，满足 Φ(z_p)=p。
 * p 只接受开区间 (0, 1)：端点 0、1 对应 ∓∞，没有有限的分位数，返回 null。
 */
export function standardQuantile(p: number): number | null {
  if (!isValidProbability(p)) {
    return null;
  }
  // 下尾与上尾对称：只对 p≤0.5 迭代，保证右侧分位数与左侧严格互为相反数
  if (p > 0.5) {
    const lower = standardQuantile(1 - p);
    return lower === null ? null : -lower;
  }
  let x = acklam(p);
  for (let i = 0; i < 3; i += 1) {
    const e = standardCdf(x) - p;
    const u = e * SQRT_2PI * Math.exp((x * x) / 2);
    const next = x - u / (1 + (x * u) / 2);
    if (!Number.isFinite(next)) {
      break;
    }
    x = next;
  }
  return Number.isFinite(x) ? x : null;
}

/** 一般正态分布的分位数 x_p=μ+σ·z_p；p 不在 (0,1) 内时返回 null */
export function normalQuantile(p: number, mu: number, sigma: number): number | null {
  const z = standardQuantile(p);
  if (z === null) {
    return null;
  }
  return safe(mu) + sanitizeSigma(sigma) * z;
}

/** 某个取值所处的百分位（0~100）：F(x)×100 */
export function percentileOf(x: number, mu: number, sigma: number): number {
  return normalCdf(x, mu, sigma) * 100;
}

/* ------------------------------------------------------------------ */
/* 与第 31—35 课的密度模型对接（DensityChart 使用）                        */
/* ------------------------------------------------------------------ */

function trim(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** 用高精度正态函数构造 DensityModel，可直接交给 DensityChart / HistogramChart */
export function makeNormalModel(mu: number, sigma: number): DensityModel {
  const m = safe(mu);
  const s = sanitizeSigma(sigma);
  return {
    kind: "bell",
    name: `N(${trim(m)}, ${trim(s)}²)`,
    pdf: (x) => normalPdf(x, m, s),
    cdf: (x) => normalCdf(x, m, s),
    view: [m - 4 * s, m + 4 * s],
    support: [m - 9 * s, m + 9 * s],
    peak: 1 / (s * SQRT_2PI),
    mean: m,
    variance: s * s,
  };
}

/* ------------------------------------------------------------------ */
/* 随机样本                                                             */
/* ------------------------------------------------------------------ */

/** 生成 n 个标准正态随机数（n 限制在 [0, 100000]） */
export function standardNormals(count: number, rng: Rng = Math.random): number[] {
  const n = clamp(Math.round(safe(count, 0)), 0, 100000);
  return Array.from({ length: n }, () => sampleStandardNormal(rng));
}

/** 线性变换 X=μ+σZ */
export function toRaw(zs: readonly number[], mu: number, sigma: number): number[] {
  const m = safe(mu);
  const s = sanitizeSigma(sigma);
  return zs.map((z) => m + s * z);
}

/** 标准化 Z=(X−μ)/σ */
export function standardize(xs: readonly number[], mu: number, sigma: number): number[] {
  return xs.map((x) => zScore(x, mu, sigma));
}

/* ------------------------------------------------------------------ */
/* 合格率与优化                                                          */
/* ------------------------------------------------------------------ */

export interface PassRate {
  /** P(L ≤ X ≤ U) */
  pass: number;
  /** P(X < L) */
  below: number;
  /** P(X > U) */
  above: number;
  /** 总不合格率 */
  fail: number;
  zLow: number;
  zHigh: number;
  /** Φ(zLow) 与 Φ(zHigh) */
  cdfLow: number;
  cdfHigh: number;
}

/** 合格范围 [L, U] 的合格率；L>U 时自动交换 */
export function passRate(mu: number, sigma: number, lower: number, upper: number): PassRate {
  const lo = Math.min(lower, upper);
  const hi = Math.max(lower, upper);
  const zLow = zScore(lo, mu, sigma);
  const zHigh = zScore(hi, mu, sigma);
  const below = standardCdf(zLow);
  const above = standardUpperTail(zHigh);
  const pass = normalIntervalProb(mu, sigma, lo, hi);
  return {
    pass,
    below,
    above,
    fail: clamp01(below + above),
    zLow,
    zHigh,
    cdfLow: below,
    cdfHigh: standardCdf(zHigh),
  };
}

/**
 * 在 μ 位于 [L,U] 内的前提下，求使合格率恰好等于 target 的 σ（合格率随 σ 增大而单调下降，用二分法）。
 * target 必须在 (0,1) 内；μ 在合格范围之外时没有单调关系，返回 null。
 */
export function sigmaForPassRate(mu: number, lower: number, upper: number, target: number): number | null {
  const lo = Math.min(lower, upper);
  const hi = Math.max(lower, upper);
  if (!isValidProbability(target) || !(mu >= lo && mu <= hi) || !(hi > lo)) {
    return null;
  }
  let a = 1e-4;
  let b = (hi - lo) * 50 + 1;
  if (normalIntervalProb(mu, a, lo, hi) < target) {
    return null;
  }
  for (let i = 0; i < 200; i += 1) {
    const mid = (a + b) / 2;
    if (normalIntervalProb(mu, mid, lo, hi) >= target) {
      a = mid;
    } else {
      b = mid;
    }
  }
  return (a + b) / 2;
}
