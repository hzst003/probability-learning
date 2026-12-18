/**
 * 第 76 课：点估计。
 * 先生成一个有限总体（例如 10000 件产品），再从中无放回随机抽样；
 * “总体真实参数”由这 10000 件实际算出，只在教学模拟中可见。
 */
import { pointEstimate, type PointEstimate } from "../../phase14/utils/estimation";
import { createRng, normal, sampleIndices, type Rng } from "../../phase14/utils/random";
import { generateLengths, pick } from "../../phase14/utils/sampling";
import { mean, populationStd, populationVariance, sampleStd, sampleVariance } from "../../phase14/utils/statistics";

export { generateLengths, pick, pointEstimate, type PointEstimate };

export interface PopulationParams {
  N: number;
  /** 总体均值 μ = Σx / N */
  mu: number;
  /** 总体方差 σ² = Σ(x − μ)² / N */
  variance: number;
  sigma: number;
}

export function populationParams(values: readonly number[]): PopulationParams {
  return {
    N: values.length,
    mu: mean(values),
    variance: populationVariance(values),
    sigma: populationStd(values),
  };
}

/** 从有限总体中无放回随机抽取 n 件，返回样本值 */
export function drawFromPopulation(population: readonly number[], n: number, rng: Rng): number[] {
  const size = Math.max(0, Math.min(population.length, Math.floor(n)));
  return pick(population, sampleIndices(population.length, size, rng));
}

export interface RepeatedEstimate {
  trial: number;
  xbar: number;
  s2: number;
  s: number;
  /** 点估计误差 x̄ − μ */
  error: number;
}

/** 重复 reps 次「抽 n 件 → 计算 x̄、s²」 */
export function repeatedPointEstimates(
  population: readonly number[],
  trueMu: number,
  n: number,
  reps: number,
  rng: Rng,
  startTrial = 1,
): RepeatedEstimate[] {
  const out: RepeatedEstimate[] = [];
  const count = Math.max(0, Math.floor(reps));
  for (let r = 0; r < count; r += 1) {
    const sample = drawFromPopulation(population, n, rng);
    const est = pointEstimate(sample, trueMu);
    out.push({ trial: startTrial + r, xbar: est.xbar, s2: est.s2, s: est.s, error: est.error });
  }
  return out;
}

export interface EstimateSummary {
  count: number;
  meanXbar: number;
  sdXbar: number;
  meanS2: number;
  meanAbsError: number;
  maxAbsError: number;
}

export function summarizeEstimates(rows: readonly RepeatedEstimate[]): EstimateSummary {
  const xs = rows.map((r) => r.xbar);
  let absSum = 0;
  let maxAbs = 0;
  for (const r of rows) {
    const a = Math.abs(r.error);
    absSum += a;
    if (a > maxAbs) maxAbs = a;
  }
  return {
    count: rows.length,
    meanXbar: mean(xs),
    sdXbar: sampleStd(xs),
    meanS2: mean(rows.map((r) => r.s2)),
    meanAbsError: rows.length > 0 ? absSum / rows.length : Number.NaN,
    maxAbsError: rows.length > 0 ? maxAbs : Number.NaN,
  };
}

/**
 * 有限总体无放回抽样时 x̄ 的理论标准误：
 * SE = (σ/√n)·√((N − n)/(N − 1))（有限总体修正系数）。
 */
export function finitePopulationSE(sigma: number, n: number, N: number): number {
  if (!(n >= 1) || !(N >= 1) || n > N) return Number.NaN;
  if (N === 1) return 0;
  return (sigma / Math.sqrt(n)) * Math.sqrt((N - n) / (N - 1));
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export interface EstimatorComparisonRow {
  key: "mean" | "median" | "first";
  label: string;
  estimates: number[];
  meanOfEstimates: number;
  sdOfEstimates: number;
}

/** 比较三种估计量（样本均值 / 样本中位数 / 只用第一件）在正态总体下的无偏性与波动 */
export function compareEstimators(mu: number, sigma: number, n: number, reps: number, seed: number): EstimatorComparisonRow[] {
  const rng = createRng(seed);
  const rows: EstimatorComparisonRow[] = [
    { key: "mean", label: "样本均值 x̄", estimates: [], meanOfEstimates: 0, sdOfEstimates: 0 },
    { key: "median", label: "样本中位数", estimates: [], meanOfEstimates: 0, sdOfEstimates: 0 },
    { key: "first", label: "只看第 1 件", estimates: [], meanOfEstimates: 0, sdOfEstimates: 0 },
  ];
  for (let r = 0; r < reps; r += 1) {
    const sample = Array.from({ length: n }, () => normal(mu, sigma, rng));
    rows[0].estimates.push(mean(sample));
    rows[1].estimates.push(median(sample));
    rows[2].estimates.push(sample[0]);
  }
  for (const row of rows) {
    row.meanOfEstimates = mean(row.estimates);
    row.sdOfEstimates = sampleStd(row.estimates);
  }
  return rows;
}

/** ÷n 与 ÷(n−1) 两种方差估计的长期平均（说明 s² 的无偏性） */
export function varianceEstimatorAverages(mu: number, sigma: number, n: number, reps: number, seed: number) {
  const rng = createRng(seed);
  let sumN = 0;
  let sumN1 = 0;
  for (let r = 0; r < reps; r += 1) {
    const sample = Array.from({ length: n }, () => normal(mu, sigma, rng));
    const s2 = sampleVariance(sample);
    sumN1 += s2;
    sumN += (s2 * (n - 1)) / n;
  }
  return { trueVariance: sigma * sigma, avgDivideByN: sumN / reps, avgDivideByNMinus1: sumN1 / reps };
}
