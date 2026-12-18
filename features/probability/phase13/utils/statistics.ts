/**
 * 第 66—70 课共用的统计工具。
 * 复用 phase12 的 RNG / 直方图 / 均值方差，并扩展右偏、双峰总体与正态密度。
 */
export {
  type Rng,
  type HistBin,
  safe,
  clamp,
  roundTo,
  fmt,
  fmtPct,
  createRng,
  randomSeed,
  mean,
  populationVariance,
  sampleVariance,
  populationStd,
  sampleStd,
  standardError,
  histogram,
  sampleStandardNormal,
  sampleNormal,
  sampleUniform,
  tossCoin,
  tossCoins,
} from "../../phase12/utils/statistics";

import {
  clamp,
  createRng,
  histogram,
  mean,
  populationStd,
  sampleNormal,
  sampleStandardNormal,
  sampleUniform,
  safe,
  type HistBin,
  type Rng,
} from "../../phase12/utils/statistics";
import { normalPdf } from "../../phase07/utils/normal";

export type PopulationKind = "normal" | "uniform" | "skewed" | "bimodal";

/** 右偏：混合两个正态，右尾更重；期望近似 μ，方差近似 σ² */
function sampleSkewed(mu: number, sigma: number, rng: Rng): number {
  const s = Math.max(1e-9, safe(sigma, 1));
  // 80% N(μ − 0.4σ, (0.75σ)²) + 20% N(μ + 1.6σ, (1.2σ)²)
  // 期望 ≈ 0.8(μ−0.4σ)+0.2(μ+1.6σ)=μ
  if (rng() < 0.8) {
    return sampleNormal(mu - 0.4 * s, 0.75 * s, rng);
  }
  return sampleNormal(mu + 1.6 * s, 1.2 * s, rng);
}

/** 双峰：各 50% 的两个正态，峰距约 2.4σ，总方差约 σ² */
function sampleBimodal(mu: number, sigma: number, rng: Rng): number {
  const s = Math.max(1e-9, safe(sigma, 1));
  const half = 1.2 * s;
  const component = 0.55 * s;
  return rng() < 0.5 ? sampleNormal(mu - half, component, rng) : sampleNormal(mu + half, component, rng);
}

export function sampleFromPopulation(
  kind: PopulationKind,
  mu: number,
  sigma: number,
  rng: Rng,
): number {
  const m = safe(mu);
  const s = Math.max(1e-9, safe(sigma, 1));
  if (kind === "normal") return sampleNormal(m, s, rng);
  if (kind === "uniform") {
    const half = s * Math.sqrt(3);
    return sampleUniform(m - half, m + half, rng);
  }
  if (kind === "skewed") return sampleSkewed(m, s, rng);
  return sampleBimodal(m, s, rng);
}

export function samplePopulationArray(
  kind: PopulationKind,
  n: number,
  mu: number,
  sigma: number,
  rng: Rng,
): number[] {
  const count = clamp(Math.floor(safe(n)), 0, 50000);
  return Array.from({ length: count }, () => sampleFromPopulation(kind, mu, sigma, rng));
}

/** 一次抽样：返回样本与样本均值 */
export function drawSampleMean(
  kind: PopulationKind,
  n: number,
  mu: number,
  sigma: number,
  rng: Rng,
): { sample: number[]; mean: number } {
  const sample = samplePopulationArray(kind, n, mu, sigma, rng);
  return { sample, mean: mean(sample) };
}

/** 重复抽样得到样本均值列表 */
export function repeatedMeans(
  kind: PopulationKind,
  sampleSize: number,
  repeats: number,
  mu: number,
  sigma: number,
  rng: Rng,
): number[] {
  const n = clamp(Math.floor(safe(sampleSize)), 1, 5000);
  const R = clamp(Math.floor(safe(repeats)), 1, 5000);
  const out: number[] = [];
  for (let r = 0; r < R; r += 1) {
    let sum = 0;
    for (let i = 0; i < n; i += 1) sum += sampleFromPopulation(kind, mu, sigma, rng);
    out.push(sum / n);
  }
  return out;
}

/** 直方图叠加理论正态密度（按频数尺度：density * N * binWidth） */
export function overlayNormalCurve(
  bins: readonly HistBin[],
  mu: number,
  sigma: number,
  totalCount: number,
): { center: number; count: number; theory: number; label: string }[] {
  const width = bins.length > 0 ? bins[0].hi - bins[0].lo : 1;
  const N = Math.max(0, totalCount);
  return bins.map((b) => ({
    center: b.center,
    count: b.count,
    theory: normalPdf(b.center, mu, sigma) * N * width,
    label: b.label,
  }));
}

/** 估计总体展示用参考样本（固定 seed 便于静态图） */
export function referencePopulation(
  kind: PopulationKind,
  mu: number,
  sigma: number,
  size: number,
  seed: number,
): number[] {
  return samplePopulationArray(kind, size, mu, sigma, createRng(seed));
}

export function summarizeMeans(means: readonly number[]): {
  meanOfMeans: number;
  stdOfMeans: number;
  count: number;
} {
  return {
    meanOfMeans: mean(means),
    stdOfMeans: populationStd(means),
    count: means.length,
  };
}

export { normalPdf };
