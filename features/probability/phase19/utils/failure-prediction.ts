/**
 * 第 99 课：设备故障预测。
 * 数据：每台设备的运行时间与是否已经故障（未故障 = 右删失），复用第 95 课的 Kaplan–Meier。
 *
 * 模型：
 * - 指数模型（风险率恒定 λ）：带删失的极大似然 λ̂ = d / Σtᵢ。
 * - 威布尔模型（风险率随时间变化）：S(t) = exp(−(t/η)^k)，带删失的极大似然，
 *   形状 k 由 Σuᵢ^k ln uᵢ / Σuᵢ^k − 1/k − (1/d)Σ_{故障} ln uᵢ = 0 二分求解（uᵢ = tᵢ / t_max，避免溢出），
 *   尺度 η = t_max·(Σuᵢ^k / d)^{1/k}。
 * - 贝叶斯指数模型：故障率 λ 的先验 Gamma(α, β)，后验 Gamma(α + d, β + Σtᵢ)。
 */
import { createRng } from "../../phase14/utils/random";
import { lnGamma } from "../../phase15/utils/distributions";
import { simulateMachines, type SurvivalRecord } from "../../phase18/utils/survival-analysis";

/** 示例设备群：40 台，真实寿命 ~ 威布尔(k = 2, η = 900 小时)，观察 360～1200 小时（固定种子 99） */
export const SAMPLE_FLEET: SurvivalRecord[] = simulateMachines(40, 2, 900, 1200, createRng(99));

export interface ExpFit {
  ok: boolean;
  rate: number;
  /** 平均寿命 1/λ */
  mean: number;
  events: number;
  exposure: number;
  logLik: number;
  aic: number;
}

export interface WeibullFit {
  ok: boolean;
  shape: number;
  scale: number;
  logLik: number;
  aic: number;
  /** 形状参数到达搜索边界（数据几乎没有离散，结果不可靠） */
  atBound: boolean;
}

const clean = (records: readonly SurvivalRecord[]) => records.filter((r) => Number.isFinite(r.time) && r.time > 0);

export function fitExponential(input: readonly SurvivalRecord[]): ExpFit {
  const records = clean(input);
  const d = records.filter((r) => r.event).length;
  const exposure = records.reduce((s, r) => s + r.time, 0);
  if (d === 0 || exposure <= 0) return { ok: false, rate: Number.NaN, mean: Number.NaN, events: d, exposure, logLik: Number.NaN, aic: Number.NaN };
  const rate = d / exposure;
  const logLik = d * Math.log(rate) - rate * exposure;
  return { ok: true, rate, mean: 1 / rate, events: d, exposure, logLik, aic: 2 - 2 * logLik };
}

export function weibullLogLik(input: readonly SurvivalRecord[], shape: number, scale: number): number {
  return clean(input).reduce((s, r) => {
    const z = (r.time / scale) ** shape;
    return s - z + (r.event ? Math.log(shape / scale) + (shape - 1) * Math.log(r.time / scale) : 0);
  }, 0);
}

const K_MIN = 0.05;
const K_MAX = 30;

export function fitWeibull(input: readonly SurvivalRecord[]): WeibullFit {
  const records = clean(input);
  const ev = records.filter((r) => r.event);
  const d = ev.length;
  const bad: WeibullFit = { ok: false, shape: Number.NaN, scale: Number.NaN, logLik: Number.NaN, aic: Number.NaN, atBound: false };
  if (d === 0) return bad;
  const tmax = Math.max(...records.map((r) => r.time));
  const u = records.map((r) => r.time / tmax);
  const lnU = u.map((v) => Math.log(v));
  const meanEvLn = ev.reduce((s, r) => s + Math.log(r.time / tmax), 0) / d;
  const g = (k: number) => {
    let a = 0;
    let b = 0;
    u.forEach((v, i) => {
      const w = v ** k;
      a += w * lnU[i];
      b += w;
    });
    return a / b - 1 / k - meanEvLn;
  };
  let lo = K_MIN;
  let hi = K_MAX;
  let atBound = false;
  if (g(lo) > 0) {
    hi = lo;
    atBound = true;
  } else if (g(hi) < 0) {
    lo = hi;
    atBound = true;
  } else {
    for (let i = 0; i < 200 && hi - lo > 1e-12; i += 1) {
      const mid = (lo + hi) / 2;
      if (g(mid) < 0) lo = mid;
      else hi = mid;
    }
  }
  const shape = (lo + hi) / 2;
  const scale = tmax * (u.reduce((s, v) => s + v ** shape, 0) / d) ** (1 / shape);
  const logLik = weibullLogLik(records, shape, scale);
  return { ok: true, shape, scale, logLik, aic: 4 - 2 * logLik, atBound };
}

export const expSurvival = (t: number, rate: number) => Math.exp(-rate * Math.max(0, t));
export const weibullSurvival = (t: number, shape: number, scale: number) => Math.exp(-((Math.max(0, t) / scale) ** shape));
export const weibullHazard = (t: number, shape: number, scale: number) => (t <= 0 && shape < 1 ? Number.POSITIVE_INFINITY : (shape / scale) * (Math.max(t, 0) / scale) ** (shape - 1));

/** 已经运行到 t 仍正常，接下来 Δ 小时内故障的条件概率：1 − S(t+Δ)/S(t) */
export function conditionalFailure(S: (t: number) => number, t: number, delta: number): number {
  const st = S(t);
  if (!(st > 0)) return Number.NaN;
  return 1 - S(t + delta) / st;
}

/** 泊松二项分布：各台设备以不同概率 pᵢ 独立故障，故障台数的精确分布 */
export function poissonBinomial(probs: readonly number[]): number[] {
  let dist = [1];
  probs.forEach((p) => {
    const next = new Array(dist.length + 1).fill(0);
    dist.forEach((v, k) => {
      next[k] += v * (1 - p);
      next[k + 1] += v * p;
    });
    dist = next;
  });
  return dist;
}

/** 使 P(故障台数 ≤ k) ≥ level 的最小 k（备件数量） */
export function quantileCount(dist: readonly number[], level: number): number {
  let c = 0;
  for (let k = 0; k < dist.length; k += 1) {
    c += dist[k];
    if (c >= level - 1e-12) return k;
  }
  return dist.length - 1;
}

/* ---------------- 伽马分布（贝叶斯故障率） ---------------- */

/** 正则化下不完全伽马函数 P(a, x) */
export function gammaP(a: number, x: number): number {
  if (!(a > 0) || x < 0) return Number.NaN;
  if (x === 0) return 0;
  const lnPre = a * Math.log(x) - x - lnGamma(a);
  if (x < a + 1) {
    let sum = 1 / a;
    let term = sum;
    for (let n = 1; n < 1000; n += 1) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    return Math.min(1, sum * Math.exp(lnPre));
  }
  const TINY = 1e-300;
  let b = x + 1 - a;
  let c = 1 / TINY;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 1000; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < TINY) d = TINY;
    c = b + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return Math.max(0, 1 - Math.exp(lnPre) * h);
}

/** Gamma(形状 a, 速率 b) 的分位数 */
export function gammaQuantile(p: number, a: number, b: number): number {
  if (!(p > 0 && p < 1) || !(a > 0) || !(b > 0)) return Number.NaN;
  let lo = 0;
  let hi = Math.max(1, a) * 10;
  while (gammaP(a, hi) < p) hi *= 2;
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2;
    if (gammaP(a, mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2 / b;
}

export function gammaPdf(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  return Math.exp(a * Math.log(b) + (a - 1) * Math.log(x) - b * x - lnGamma(a));
}

export interface GammaPosterior {
  priorShape: number;
  priorRate: number;
  shape: number;
  rate: number;
  priorMean: number;
  /** 后验平均故障率 (α + d)/(β + Σt) */
  mean: number;
  lower: number;
  upper: number;
}

export function gammaPosterior(input: readonly SurvivalRecord[], priorShape: number, priorRate: number, level = 0.9): GammaPosterior {
  const records = clean(input);
  const d = records.filter((r) => r.event).length;
  const exposure = records.reduce((s, r) => s + r.time, 0);
  const shape = priorShape + d;
  const rate = priorRate + exposure;
  const tail = (1 - level) / 2;
  return {
    priorShape,
    priorRate,
    shape,
    rate,
    priorMean: priorShape / priorRate,
    mean: shape / rate,
    lower: gammaQuantile(tail, shape, rate),
    upper: gammaQuantile(1 - tail, shape, rate),
  };
}

export type ModelKind = "km" | "exponential" | "weibull";

export const MODEL_LABEL: Record<ModelKind, string> = {
  km: "Kaplan–Meier（不假设分布）",
  exponential: "指数模型（风险率恒定）",
  weibull: "威布尔模型（风险率可随时间变化）",
};
