/**
 * 二项分布精确计算 + 正态近似（含连续性修正）。
 * 精确 PMF/CDF 复用 phase05 对数域算法，并对大 n 用递推窗口加速图表。
 */
import {
  binomialMean,
  binomialPmf,
  binomialSd,
  binomialVariance,
  sanitizeBinomial,
} from "../../phase05/utils/discrete";
import { normalCdf, normalPdf } from "../../phase07/utils/normal";
import { clamp, safe } from "./statistics";

export {
  binomialMean,
  binomialPmf,
  binomialSd,
  binomialVariance,
  sanitizeBinomial,
};

/** np 与 n(1-p) 均 ≥ 阈值建议阈值时，正态近似通常较可靠 */
export const NORMAL_APPROX_RULE = 5;

export function normalApproxOk(n: number, p: number): boolean {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  return nn * pp >= NORMAL_APPROX_RULE && nn * (1 - pp) >= NORMAL_APPROX_RULE;
}

export function normalApproxWarning(n: number, p: number): string | null {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  const np = nn * pp;
  const nq = nn * (1 - pp);
  if (np >= NORMAL_APPROX_RULE && nq >= NORMAL_APPROX_RULE) return null;
  return `当前 np=${np.toFixed(2)}，n(1−p)=${nq.toFixed(2)}。经验上两者都 ≥ ${NORMAL_APPROX_RULE} 时正态近似更可靠；此时近似可能偏差较大。`;
}

/**
 * 用递推比计算窗口内精确 PMF：P(k+1)/P(k)=(n−k)/(k+1)·p/(1−p)
 * 比逐点 logChoose 快，适合图表。
 */
export function binomialPmfWindow(
  n: number,
  p: number,
  lo: number,
  hi: number,
): { k: number; pmf: number }[] {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  const a = clamp(Math.floor(safe(lo)), 0, nn);
  const b = clamp(Math.floor(safe(hi)), a, nn);
  if (pp === 0) {
    return a === 0 ? [{ k: 0, pmf: 1 }] : [];
  }
  if (pp === 1) {
    return b === nn ? [{ k: nn, pmf: 1 }] : a <= nn && nn <= b ? [{ k: nn, pmf: 1 }] : [];
  }

  // 从 mode 附近开始，向两侧递推更稳；这里从 lo 起用精确起点再递推
  let pk = binomialPmf(nn, pp, a);
  const out: { k: number; pmf: number }[] = [{ k: a, pmf: pk }];
  const odds = pp / (1 - pp);
  for (let k = a; k < b; k += 1) {
    pk *= ((nn - k) / (k + 1)) * odds;
    out.push({ k: k + 1, pmf: pk });
  }
  return out;
}

/** 自动选取展示窗口：均值 ± span·σ，至少覆盖 [0,n] 内一段 */
export function binomialDisplayRange(
  n: number,
  p: number,
  span = 4,
  maxWidth = 400,
): { lo: number; hi: number } {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  const mu = binomialMean(nn, pp);
  const sd = Math.max(1e-9, binomialSd(nn, pp));
  let lo = Math.floor(mu - span * sd);
  let hi = Math.ceil(mu + span * sd);
  lo = clamp(lo, 0, nn);
  hi = clamp(hi, lo, nn);
  if (hi - lo > maxWidth) {
    const mid = Math.round(mu);
    lo = clamp(mid - Math.floor(maxWidth / 2), 0, nn);
    hi = clamp(lo + maxWidth, lo, nn);
  }
  return { lo, hi };
}

/**
 * 精确 CDF：P(X ≤ k)。对大 n 用互补概率与递推求和。
 * 不允许用正态近似冒充。
 */
export function binomialCdfExact(n: number, p: number, k: number): number {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  if (!Number.isFinite(k)) return 0;
  const kk = Math.floor(k);
  if (kk < 0) return 0;
  if (kk >= nn) return 1;
  if (pp === 0) return 1;
  if (pp === 1) return kk >= nn ? 1 : 0;

  const mu = nn * pp;
  // 若 k 在右尾，算 1 − P(X ≤ k 的补) 更稳更快
  if (kk > mu) {
    return clamp(1 - binomialSurvivalExact(nn, pp, kk + 1), 0, 1);
  }
  return clamp(sumPmfFromTo(nn, pp, 0, kk), 0, 1);
}

/** P(X ≥ k) 精确 */
export function binomialSurvivalExact(n: number, p: number, k: number): number {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  if (!Number.isFinite(k)) return 0;
  const kk = Math.ceil(k);
  if (kk <= 0) return 1;
  if (kk > nn) return 0;
  if (pp === 0) return kk <= 0 ? 1 : 0;
  if (pp === 1) return kk <= nn ? 1 : 0;

  const mu = nn * pp;
  if (kk - 1 < mu) {
    // P(X≥k)=1−P(X≤k−1)
    return clamp(1 - sumPmfFromTo(nn, pp, 0, kk - 1), 0, 1);
  }
  return clamp(sumPmfFromTo(nn, pp, kk, nn), 0, 1);
}

function sumPmfFromTo(n: number, p: number, from: number, to: number): number {
  if (from > to) return 0;
  let pk = binomialPmf(n, p, from);
  let sum = pk;
  const odds = p / (1 - p);
  for (let k = from; k < to; k += 1) {
    pk *= ((n - k) / (k + 1)) * odds;
    sum += pk;
  }
  return sum;
}

export function binomialExactPk(n: number, p: number, k: number): number {
  return binomialPmf(n, p, Math.floor(k));
}

/** 正态近似 N(np, np(1−p))，可选连续性修正 */
export function binomialNormalApprox(
  n: number,
  p: number,
  k: number,
  kind: "leq" | "geq" | "eq",
  continuityCorrection = true,
): number {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  const mu = binomialMean(nn, pp);
  const sd = binomialSd(nn, pp);
  if (sd < 1e-12) {
    if (kind === "eq") return k === mu ? 1 : 0;
    if (kind === "leq") return k >= mu ? 1 : 0;
    return k <= mu ? 1 : 0;
  }
  const kk = safe(k);
  if (kind === "leq") {
    const x = continuityCorrection ? kk + 0.5 : kk;
    return normalCdf(x, mu, sd);
  }
  if (kind === "geq") {
    const x = continuityCorrection ? kk - 0.5 : kk;
    return 1 - normalCdf(x, mu, sd);
  }
  // P(X=k) ≈ Φ(k+0.5) − Φ(k−0.5)
  if (continuityCorrection) {
    return Math.max(0, normalCdf(kk + 0.5, mu, sd) - normalCdf(kk - 0.5, mu, sd));
  }
  return normalPdf(kk, mu, sd);
}

export interface CompareRow {
  k: number;
  exact: number;
  approx: number;
  density: number;
}

/** 图表用：精确柱 + 正态密度（按概率质量尺度） */
export function compareBinomialNormal(
  n: number,
  p: number,
  lo?: number,
  hi?: number,
): CompareRow[] {
  const { n: nn, p: pp } = sanitizeBinomial(n, p);
  const range = lo !== undefined && hi !== undefined ? { lo, hi } : binomialDisplayRange(nn, pp);
  const window = binomialPmfWindow(nn, pp, range.lo, range.hi);
  const mu = binomialMean(nn, pp);
  const sd = binomialSd(nn, pp);
  return window.map(({ k, pmf }) => ({
    k,
    exact: pmf,
    approx: binomialNormalApprox(nn, pp, k, "eq", true),
    density: normalPdf(k, mu, sd),
  }));
}
