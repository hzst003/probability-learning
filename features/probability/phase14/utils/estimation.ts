/**
 * 第 73—75 课：重复抽样、抽样分布与点估计。
 */
import { createRng, normal, type Rng } from "./random";
import { mean, populationVariance, sampleStd, sampleVariance, standardError } from "./statistics";

/** 从正态总体 N(μ, σ²) 抽取 n 件产品的长度 */
export function drawNormalSample(mu: number, sigma: number, n: number, rng: Rng): number[] {
  const count = Math.max(0, Math.floor(n));
  return Array.from({ length: count }, () => normal(mu, sigma, rng));
}

/** 重复 R 次「抽 n 件 → 求平均」，返回 R 个样本均值 */
export function repeatedSampleMeans(mu: number, sigma: number, n: number, R: number, rng: Rng): number[] {
  const size = Math.max(1, Math.floor(n));
  const reps = Math.max(0, Math.floor(R));
  const out = new Array<number>(reps);
  for (let r = 0; r < reps; r += 1) {
    let s = 0;
    for (let i = 0; i < size; i += 1) s += normal(mu, sigma, rng);
    out[r] = s / size;
  }
  return out;
}

export interface PointEstimate {
  n: number;
  /** μ 的点估计 x̄ */
  xbar: number;
  /** σ² 的点估计 s² */
  s2: number;
  s: number;
  /** 估计误差 x̄ − μ（教学模式下已知 μ） */
  error: number;
}

export function pointEstimate(sample: readonly number[], trueMu: number): PointEstimate {
  const xbar = mean(sample);
  const s2 = sampleVariance(sample);
  return { n: sample.length, xbar, s2, s: Math.sqrt(s2), error: xbar - trueMu };
}

export interface EstimationQualityRow {
  n: number;
  estimates: number[];
  meanOfEstimates: number;
  sdOfEstimates: number;
  /** 平均绝对误差 */
  meanAbsError: number;
  maxAbsError: number;
  /** |误差| ≤ tolerance 的比例 */
  withinTolerance: number;
  theorySE: number;
}

/** 对多个样本量各重复 reps 次点估计，比较估计稳定性 */
export function compareEstimationQuality(
  mu: number,
  sigma: number,
  sampleSizes: readonly number[],
  reps: number,
  tolerance: number,
  seed: number,
): EstimationQualityRow[] {
  const rng = createRng(seed);
  return sampleSizes.map((n) => {
    const estimates = repeatedSampleMeans(mu, sigma, n, reps, rng);
    let absSum = 0;
    let maxAbs = 0;
    let within = 0;
    for (const e of estimates) {
      const a = Math.abs(e - mu);
      absSum += a;
      if (a > maxAbs) maxAbs = a;
      if (a <= tolerance) within += 1;
    }
    return {
      n,
      estimates,
      meanOfEstimates: mean(estimates),
      sdOfEstimates: sampleStd(estimates),
      meanAbsError: estimates.length > 0 ? absSum / estimates.length : Number.NaN,
      maxAbsError: maxAbs,
      withinTolerance: estimates.length > 0 ? within / estimates.length : Number.NaN,
      theorySE: standardError(sigma, n),
    };
  });
}

export interface VarianceBiasResult {
  reps: number;
  trueVariance: number;
  /** 分母用 n 的平均结果（系统性偏小） */
  avgDivideByN: number;
  /** 分母用 n−1 的平均结果（接近真实方差） */
  avgDivideByNMinus1: number;
}

/** 用重复抽样说明为什么样本方差除以 n−1 */
export function varianceBiasDemo(mu: number, sigma: number, n: number, reps: number, seed: number): VarianceBiasResult {
  const rng = createRng(seed);
  let sumN = 0;
  let sumN1 = 0;
  for (let r = 0; r < reps; r += 1) {
    const sample = drawNormalSample(mu, sigma, n, rng);
    sumN += populationVariance(sample);
    sumN1 += sampleVariance(sample);
  }
  return {
    reps,
    trueVariance: sigma * sigma,
    avgDivideByN: sumN / reps,
    avgDivideByNMinus1: sumN1 / reps,
  };
}
