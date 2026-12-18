/**
 * 第 76—80 课共用的分布函数。
 *
 * - 标准正态 φ、Φ、Φ⁻¹ 直接复用第 36—40 课的高精度实现（erfc 级数 / 连分式 + Acklam 逼近 + Halley 修正）。
 * - Student t 分布：
 *   F(t) 由正则化不完全 Beta 函数给出：P(T > |t|) = ½·I_x(ν/2, ½)，x = ν/(ν+t²)；
 *   I_x(a,b) 用 Lentz 连分式求值，lnΓ 用 Lanczos 逼近（相对误差约 1e-15）。
 *   分位数 t_p 用“有界牛顿法 + 二分保护”求解 P(T > t) = 1 − p，收敛到 1e-12。
 * - 自由度 ν 必须为正；非法输入返回 NaN，由界面负责提示。
 */
import { standardCdf, standardPdf, standardQuantile } from "../../phase07/utils/normal";

export { standardCdf, standardPdf, standardQuantile };

/* ------------------------------------------------------------------ */
/* 标准正态的尾部概率与临界值                                            */
/* ------------------------------------------------------------------ */

/** 右尾 P(Z > z)；用 Φ(−z) 计算，z 很大时仍有相对精度 */
export function normalUpperTail(z: number): number {
  if (Number.isNaN(z)) return Number.NaN;
  return standardCdf(-z);
}

/** 标准正态分位数 z_p（Φ(z_p) = p）；p 不在 (0,1) 时返回 NaN */
export function normalQuantile(p: number): number {
  const z = standardQuantile(p);
  return z === null ? Number.NaN : z;
}

/* ------------------------------------------------------------------ */
/* lnΓ 与正则化不完全 Beta 函数                                          */
/* ------------------------------------------------------------------ */

const LANCZOS_G = 7;
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** ln Γ(x)，x > 0 */
export function lnGamma(x: number): number {
  if (!(x > 0)) return Number.NaN;
  if (x < 0.5) {
    // 反射公式 Γ(x)Γ(1−x) = π / sin(πx)
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  }
  const z = x - 1;
  let a = LANCZOS[0];
  const t = z + LANCZOS_G + 0.5;
  for (let i = 1; i < LANCZOS.length; i += 1) a += LANCZOS[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

/** 不完全 Beta 的连分式部分（Numerical Recipes betacf，修正 Lentz 法） */
function betaContinuedFraction(x: number, a: number, b: number): number {
  const TINY = 1e-300;
  const EPS = 1e-15;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 500; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** 正则化不完全 Beta 函数 I_x(a, b)，0 ≤ x ≤ 1，a, b > 0 */
export function regularizedBeta(x: number, a: number, b: number): number {
  if (!(a > 0) || !(b > 0) || Number.isNaN(x)) return Number.NaN;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lnFront = lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log1p(-x);
  const front = Math.exp(lnFront);
  // 连分式在 x < (a+1)/(a+b+2) 时收敛快；否则用对称关系 I_x(a,b) = 1 − I_{1−x}(b,a)
  if (x < (a + 1) / (a + b + 2)) {
    return (front * betaContinuedFraction(x, a, b)) / a;
  }
  return 1 - (front * betaContinuedFraction(1 - x, b, a)) / b;
}

/* ------------------------------------------------------------------ */
/* Student t 分布                                                       */
/* ------------------------------------------------------------------ */

export function isValidDf(df: number): boolean {
  return Number.isFinite(df) && df > 0;
}

/** t 分布密度 f(t) = Γ((ν+1)/2) / (√(νπ) Γ(ν/2)) · (1 + t²/ν)^{−(ν+1)/2} */
export function tPdf(t: number, df: number): number {
  if (!isValidDf(df) || Number.isNaN(t)) return Number.NaN;
  if (!Number.isFinite(t)) return 0;
  const lnC = lnGamma((df + 1) / 2) - lnGamma(df / 2) - 0.5 * Math.log(df * Math.PI);
  return Math.exp(lnC - ((df + 1) / 2) * Math.log1p((t * t) / df));
}

/** 右尾 P(T > t) */
export function tUpperTail(t: number, df: number): number {
  if (!isValidDf(df) || Number.isNaN(t)) return Number.NaN;
  if (t === Infinity) return 0;
  if (t === -Infinity) return 1;
  const x = df / (df + t * t);
  const half = 0.5 * regularizedBeta(x, df / 2, 0.5);
  return t >= 0 ? half : 1 - half;
}

/** 分布函数 P(T ≤ t) */
export function tCdf(t: number, df: number): number {
  if (!isValidDf(df) || Number.isNaN(t)) return Number.NaN;
  return tUpperTail(-t, df);
}

/** 求 t ≥ 0，使 P(T > t) = q（0 < q ≤ 0.5） */
function tUpperQuantile(q: number, df: number): number {
  if (q === 0.5) return 0;
  // ν = 1、2 有闭式解
  if (df === 1) return Math.tan(Math.PI * (0.5 - q));
  if (df === 2) {
    const p = 1 - q;
    return (2 * p - 1) / Math.sqrt(2 * p * (1 - p));
  }
  let lo = 0;
  let hi = Math.max(1, normalQuantile(1 - q));
  while (tUpperTail(hi, df) > q) {
    lo = hi;
    hi *= 2;
    if (hi > 1e12) return hi;
  }
  let t = Math.min(Math.max(normalQuantile(1 - q), lo), hi);
  for (let i = 0; i < 200; i += 1) {
    const diff = tUpperTail(t, df) - q;
    if (Math.abs(diff) <= 1e-15 * Math.max(q, 1e-300)) break;
    if (diff > 0) lo = t;
    else hi = t;
    const pdf = tPdf(t, df);
    let next = pdf > 0 ? t + diff / pdf : Number.NaN;
    if (!(next > lo && next < hi)) next = 0.5 * (lo + hi);
    if (Math.abs(next - t) <= 1e-13 * Math.max(1, Math.abs(t))) {
      t = next;
      break;
    }
    t = next;
  }
  return t;
}

/** t 分布分位数 t_p（P(T ≤ t_p) = p）；p ∉ (0,1) 或 ν ≤ 0 时返回 NaN */
export function tQuantile(p: number, df: number): number {
  if (!isValidDf(df) || !(p > 0 && p < 1)) return Number.NaN;
  if (p < 0.5) return -tUpperQuantile(p, df);
  return tUpperQuantile(1 - p, df);
}

/* ------------------------------------------------------------------ */
/* 统一接口：z 或 t                                                     */
/* ------------------------------------------------------------------ */

/** df = null 表示标准正态（z），否则为自由度 df 的 t 分布 */
export type RefDist = { df: number | null };

export function refPdf(x: number, df: number | null): number {
  return df === null ? standardPdf(x) : tPdf(x, df);
}

export function refCdf(x: number, df: number | null): number {
  return df === null ? standardCdf(x) : tCdf(x, df);
}

export function refUpperTail(x: number, df: number | null): number {
  return df === null ? normalUpperTail(x) : tUpperTail(x, df);
}

export function refQuantile(p: number, df: number | null): number {
  return df === null ? normalQuantile(p) : tQuantile(p, df);
}

/** 双侧临界值：z_{α/2} 或 t_{α/2, df}（上 α/2 分位点） */
export function twoSidedCritical(confidence: number, df: number | null): number {
  if (!(confidence > 0 && confidence < 1)) return Number.NaN;
  const alpha = 1 - confidence;
  return refQuantile(1 - alpha / 2, df);
}

/* ------------------------------------------------------------------ */
/* 卡方分布密度（供 t 检验的理论功效积分使用）                            */
/* ------------------------------------------------------------------ */

/**
 * S = √(V/ν)（V ~ χ²(ν)）的密度 f_S(s) = 2νs · f_V(νs²)。
 * 用对数形式计算，ν = 1 时 s → 0 也保持有限。
 */
export function scaledChiPdf(s: number, df: number): number {
  if (!isValidDf(df) || !(s > 0)) return 0;
  const k = df;
  const v = k * s * s;
  const ln = Math.log(2 * k * s) + (k / 2 - 1) * Math.log(v) - v / 2 - (k / 2) * Math.LN2 - lnGamma(k / 2);
  return Math.exp(ln);
}
