/**
 * 第 81—85 课共用的分布函数。
 *
 * - 标准正态与 Student t：直接复用第 76—80 课的实现（Lentz 连分式求正则化不完全 Beta）。
 * - F 分布：P(F > f) = I_x(d₂/2, d₁/2)，x = d₂ / (d₂ + d₁ f)。
 * - 卡方分布：P(χ² > x) = Q(k/2, x/2)，Q 为正则化上不完全 Gamma 函数
 *   （x < a+1 用级数求 P，否则用 Lentz 连分式求 Q，精度约 1e-14）。
 * - 学生化极差分布（Tukey HSD 用）：对 S = √(V/ν) 的密度做数值积分。
 * - 分位数统一用“二分 + 单调性”求解，收敛到 1e-10。
 * 非法输入返回 NaN，由界面负责提示。
 */
import {
  isValidDf,
  lnGamma,
  normalQuantile,
  normalUpperTail,
  regularizedBeta,
  scaledChiPdf,
  standardCdf,
  standardPdf,
  tCdf,
  tPdf,
  tQuantile,
  tUpperTail,
} from "../../phase15/utils/distributions";

export {
  isValidDf,
  lnGamma,
  normalQuantile,
  normalUpperTail,
  regularizedBeta,
  standardCdf,
  standardPdf,
  tCdf,
  tPdf,
  tQuantile,
  tUpperTail,
};

/* ------------------------------------------------------------------ */
/* 正则化不完全 Gamma 函数                                               */
/* ------------------------------------------------------------------ */

function gammaSeries(a: number, x: number): number {
  let sum = 1 / a;
  let term = sum;
  let ap = a;
  for (let n = 1; n <= 1000; n += 1) {
    ap += 1;
    term *= x / ap;
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-16) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

function gammaContinuedFraction(a: number, x: number): number {
  const TINY = 1e-300;
  let b = x + 1 - a;
  let c = 1 / TINY;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 1000; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < TINY) d = TINY;
    c = b + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

/** 正则化下不完全 Gamma P(a, x) */
export function regularizedGammaP(a: number, x: number): number {
  if (!(a > 0) || Number.isNaN(x)) return Number.NaN;
  if (x <= 0) return 0;
  if (x === Infinity) return 1;
  return x < a + 1 ? gammaSeries(a, x) : 1 - gammaContinuedFraction(a, x);
}

/** 正则化上不完全 Gamma Q(a, x) = 1 − P(a, x)；x 很大时仍保持相对精度 */
export function regularizedGammaQ(a: number, x: number): number {
  if (!(a > 0) || Number.isNaN(x)) return Number.NaN;
  if (x <= 0) return 1;
  if (x === Infinity) return 0;
  return x < a + 1 ? 1 - gammaSeries(a, x) : gammaContinuedFraction(a, x);
}

/* ------------------------------------------------------------------ */
/* 卡方分布                                                             */
/* ------------------------------------------------------------------ */

export function chiSquarePdf(x: number, df: number): number {
  if (!isValidDf(df) || Number.isNaN(x)) return Number.NaN;
  if (x < 0) return 0;
  if (x === 0) return df === 2 ? 0.5 : df < 2 ? Infinity : 0;
  const k = df / 2;
  return Math.exp((k - 1) * Math.log(x) - x / 2 - k * Math.LN2 - lnGamma(k));
}

/** 右尾 P(χ² > x) */
export function chiSquareUpperTail(x: number, df: number): number {
  if (!isValidDf(df) || Number.isNaN(x)) return Number.NaN;
  return regularizedGammaQ(df / 2, x / 2);
}

export function chiSquareCdf(x: number, df: number): number {
  if (!isValidDf(df) || Number.isNaN(x)) return Number.NaN;
  return regularizedGammaP(df / 2, x / 2);
}

/* ------------------------------------------------------------------ */
/* F 分布                                                               */
/* ------------------------------------------------------------------ */

export function fPdf(f: number, d1: number, d2: number): number {
  if (!isValidDf(d1) || !isValidDf(d2) || Number.isNaN(f)) return Number.NaN;
  if (f < 0) return 0;
  if (f === 0) return d1 === 2 ? 1 : d1 < 2 ? Infinity : 0;
  const ln =
    0.5 * (d1 * Math.log(d1 * f) + d2 * Math.log(d2) - (d1 + d2) * Math.log(d1 * f + d2)) -
    Math.log(f) -
    (lnGamma(d1 / 2) + lnGamma(d2 / 2) - lnGamma((d1 + d2) / 2));
  return Math.exp(ln);
}

/** 右尾 P(F > f) */
export function fUpperTail(f: number, d1: number, d2: number): number {
  if (!isValidDf(d1) || !isValidDf(d2) || Number.isNaN(f)) return Number.NaN;
  if (f <= 0) return 1;
  if (f === Infinity) return 0;
  return regularizedBeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
}

export function fCdf(f: number, d1: number, d2: number): number {
  return 1 - fUpperTail(f, d1, d2);
}

/* ------------------------------------------------------------------ */
/* 通用：由单调递减的右尾函数求上分位点                                   */
/* ------------------------------------------------------------------ */

/** 求 x ≥ 0 使 upperTail(x) = q（upperTail 单调递减，upperTail(0) ≥ q） */
function solveUpper(upperTail: (x: number) => number, q: number): number {
  if (!(q > 0 && q < 1)) return Number.NaN;
  let lo = 0;
  let hi = 1;
  while (upperTail(hi) > q) {
    lo = hi;
    hi *= 2;
    if (hi > 1e10) return Number.NaN;
  }
  // Illinois 割线法：始终保持根在 [lo, hi] 内，通常 10 次左右收敛
  let flo = upperTail(lo) - q;
  let fhi = upperTail(hi) - q;
  let side = 0;
  let x = 0.5 * (lo + hi);
  for (let i = 0; i < 100; i += 1) {
    x = flo === fhi ? 0.5 * (lo + hi) : (lo * fhi - hi * flo) / (fhi - flo);
    if (!(x > lo && x < hi)) x = 0.5 * (lo + hi);
    const fx = upperTail(x) - q;
    if (fx === 0 || hi - lo <= 1e-11 * Math.max(1, hi)) break;
    if (fx > 0) {
      lo = x;
      flo = fx;
      if (side === -1) fhi /= 2;
      side = -1;
    } else {
      hi = x;
      fhi = fx;
      if (side === 1) flo /= 2;
      side = 1;
    }
    if (Math.abs(fx) <= 1e-14 * q) break;
  }
  return x;
}

/** 卡方上 α 分位点 χ²_{α}(df)：P(χ² > c) = α */
export function chiSquareCritical(alpha: number, df: number): number {
  if (!isValidDf(df)) return Number.NaN;
  return solveUpper((x) => chiSquareUpperTail(x, df), alpha);
}

/** F 上 α 分位点 F_{α}(d1, d2)：P(F > c) = α */
export function fCritical(alpha: number, d1: number, d2: number): number {
  if (!isValidDf(d1) || !isValidDf(d2)) return Number.NaN;
  return solveUpper((x) => fUpperTail(x, d1, d2), alpha);
}

/* ------------------------------------------------------------------ */
/* 学生化极差分布（Tukey HSD）                                          */
/* ------------------------------------------------------------------ */

/**
 * k 个独立标准正态的极差 W 的分布函数：
 * P(W ≤ w) = k ∫ φ(z) [Φ(z) − Φ(z − w)]^{k−1} dz
 */
function rangeCdf(w: number, k: number): number {
  if (!(w > 0)) return 0;
  const lo = -8;
  const hi = 8;
  const steps = 160;
  const h = (hi - lo) / steps;
  let acc = 0;
  for (let i = 0; i <= steps; i += 1) {
    const z = lo + i * h;
    const weight = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
    const inner = standardCdf(z) - standardCdf(z - w);
    acc += weight * standardPdf(z) * Math.pow(Math.max(0, inner), k - 1);
  }
  return Math.min(1, Math.max(0, (k * acc * h) / 3));
}

/**
 * 学生化极差 Q = W / S（S = √(V/ν)，V ~ χ²(ν)）的右尾 P(Q > q)。
 * 对 S 做 Simpson 数值积分：P(Q ≤ q) = ∫ f_S(s) · P(W ≤ q s) ds。
 * 精度约 1e-5，足够用于教学中的 Tukey HSD。
 */
export function studentizedRangeUpperTail(q: number, k: number, df: number): number {
  if (!(k >= 2) || !isValidDf(df) || Number.isNaN(q)) return Number.NaN;
  if (q <= 0) return 1;
  const sMax = Math.sqrt((df + 15 * Math.sqrt(2 * df) + 40) / df);
  const steps = 240;
  const h = sMax / steps;
  let acc = 0;
  for (let i = 0; i <= steps; i += 1) {
    const s = i === 0 ? 1e-12 : i * h;
    const weight = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
    acc += weight * scaledChiPdf(s, df) * rangeCdf(q * s, k);
  }
  const cdf = Math.min(1, Math.max(0, (acc * h) / 3));
  return 1 - cdf;
}

export function studentizedRangeCritical(alpha: number, k: number, df: number): number {
  if (!(k >= 2) || !isValidDf(df)) return Number.NaN;
  return solveUpper((x) => studentizedRangeUpperTail(x, k, df), alpha);
}

/* ------------------------------------------------------------------ */
/* 检验方向与 P 值（z / t 通用）                                         */
/* ------------------------------------------------------------------ */

/** left：H₁ 为“小于”；right：H₁ 为“大于”；two：H₁ 为“不等于” */
export type TestDirection = "left" | "right" | "two";

export const DIRECTION_LABEL: Record<TestDirection, string> = {
  left: "左侧检验",
  right: "右侧检验",
  two: "双侧检验",
};

export function alternativeSymbol(direction: TestDirection): string {
  return direction === "left" ? "<" : direction === "right" ? ">" : "\\neq";
}

/** df = null 表示标准正态 */
export function refUpperTail(x: number, df: number | null): number {
  return df === null ? normalUpperTail(x) : tUpperTail(x, df);
}

export function refQuantile(p: number, df: number | null): number {
  return df === null ? normalQuantile(p) : tQuantile(p, df);
}

export function refPdf(x: number, df: number | null): number {
  return df === null ? standardPdf(x) : tPdf(x, df);
}

export function directionalPValue(stat: number, direction: TestDirection, df: number | null): number {
  if (Number.isNaN(stat)) return Number.NaN;
  if (direction === "right") return refUpperTail(stat, df);
  if (direction === "left") return refUpperTail(-stat, df);
  return Math.min(1, 2 * refUpperTail(Math.abs(stat), df));
}

export interface CriticalValues {
  /** 统计量 ≤ lower 时拒绝；不存在时为 null */
  lower: number | null;
  /** 统计量 ≥ upper 时拒绝；不存在时为 null */
  upper: number | null;
}

export function directionalCritical(alpha: number, direction: TestDirection, df: number | null): CriticalValues {
  if (!(alpha > 0 && alpha < 1)) return { lower: null, upper: null };
  if (direction === "right") return { lower: null, upper: refQuantile(1 - alpha, df) };
  if (direction === "left") return { lower: refQuantile(alpha, df), upper: null };
  const c = refQuantile(1 - alpha / 2, df);
  return { lower: -c, upper: c };
}

/* ------------------------------------------------------------------ */
/* 格式化                                                               */
/* ------------------------------------------------------------------ */

/** P 值显示：很小时用科学计数法 */
export function fmtP(p: number): string {
  if (!Number.isFinite(p)) return "—";
  if (p === 0) return "< 1e-300";
  if (p < 1e-4) return p.toExponential(2);
  return (Math.round(p * 1e5) / 1e5).toFixed(5);
}

/** KaTeX 用的数字（去掉多余的 0，负数加括号可选） */
export function texNum(v: number, digits = 4): string {
  if (!Number.isFinite(v)) return "\\text{—}";
  if (v !== 0 && Math.abs(v) < 1e-4) {
    const [m, e] = v.toExponential(2).split("e");
    return `${m}\\times10^{${Number(e)}}`;
  }
  const r = Math.round(v * 10 ** digits) / 10 ** digits;
  return String(r === 0 ? 0 : r);
}
