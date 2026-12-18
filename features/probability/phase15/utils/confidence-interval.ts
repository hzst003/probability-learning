/**
 * 第 77—78 课：总体均值的置信区间与覆盖率模拟。
 *
 * σ 已知：x̄ ± z_{α/2} · σ/√n
 * σ 未知：x̄ ± t_{α/2, n−1} · s/√n
 */
import { normal, type Rng } from "../../phase14/utils/random";
import { twoSidedCritical } from "./distributions";

export type IntervalMethod = "z" | "t";

export interface IntervalInput {
  xbar: number;
  /** σ 已知时为 σ，否则为样本标准差 s */
  sd: number;
  n: number;
  /** 置信水平 1 − α，例如 0.95 */
  confidence: number;
  sigmaKnown: boolean;
}

export interface IntervalResult {
  ok: true;
  method: IntervalMethod;
  /** t 区间的自由度 n − 1；z 区间为 null */
  df: number | null;
  se: number;
  critical: number;
  margin: number;
  lower: number;
  upper: number;
  width: number;
}

export interface IntervalError {
  ok: false;
  message: string;
}

export function validateIntervalInput(input: IntervalInput): string | null {
  const { xbar, sd, n, confidence, sigmaKnown } = input;
  if (!Number.isFinite(xbar)) return "样本均值必须是有限数字。";
  if (!Number.isFinite(sd) || sd <= 0) return sigmaKnown ? "总体标准差 σ 必须大于 0。" : "样本标准差 s 必须大于 0。";
  if (!Number.isInteger(n) || n < 1) return "样本数量 n 必须是正整数。";
  if (!sigmaKnown && n < 2) return "σ 未知时用 t 区间，需要 n ≥ 2（自由度 n − 1 ≥ 1）。";
  if (!(confidence > 0 && confidence < 1)) return "置信水平必须在 0 与 1 之间。";
  return null;
}

export function computeInterval(input: IntervalInput): IntervalResult | IntervalError {
  const message = validateIntervalInput(input);
  if (message) return { ok: false, message };
  const { xbar, sd, n, confidence, sigmaKnown } = input;
  const df = sigmaKnown ? null : n - 1;
  const se = sd / Math.sqrt(n);
  const critical = twoSidedCritical(confidence, df);
  const margin = critical * se;
  return {
    ok: true,
    method: sigmaKnown ? "z" : "t",
    df,
    se,
    critical,
    margin,
    lower: xbar - margin,
    upper: xbar + margin,
    width: 2 * margin,
  };
}

/** 由一组样本数据直接计算区间（σ 为 null 时使用 s 与 t 分布） */
export function intervalFromSample(sample: readonly number[], confidence: number, sigma: number | null): IntervalResult | IntervalError {
  const n = sample.length;
  if (n === 0) return { ok: false, message: "样本为空。" };
  let sum = 0;
  for (const v of sample) sum += v;
  const xbar = sum / n;
  let sd = sigma ?? Number.NaN;
  if (sigma === null) {
    let ss = 0;
    for (const v of sample) ss += (v - xbar) ** 2;
    sd = n >= 2 ? Math.sqrt(ss / (n - 1)) : Number.NaN;
  }
  return computeInterval({ xbar, sd, n, confidence, sigmaKnown: sigma !== null });
}

export interface SimulatedInterval {
  trial: number;
  xbar: number;
  lower: number;
  upper: number;
  covers: boolean;
}

/**
 * 覆盖率模拟：从 N(μ, σ²) 重复抽取 n 件，每次构造一个置信区间，判断是否覆盖真实 μ。
 * method = "z"：使用已知 σ；method = "t"：使用每次样本自己的 s 与 t_{α/2,n−1}。
 */
export function simulateCoverage(
  mu: number,
  sigma: number,
  n: number,
  confidence: number,
  method: IntervalMethod,
  reps: number,
  rng: Rng,
  startTrial = 1,
): SimulatedInterval[] {
  const size = Math.max(method === "t" ? 2 : 1, Math.floor(n));
  const df = method === "t" ? size - 1 : null;
  const critical = twoSidedCritical(confidence, df);
  const out: SimulatedInterval[] = [];
  const sample = new Array<number>(size);
  for (let r = 0; r < Math.max(0, Math.floor(reps)); r += 1) {
    let sum = 0;
    for (let i = 0; i < size; i += 1) {
      sample[i] = normal(mu, sigma, rng);
      sum += sample[i];
    }
    const xbar = sum / size;
    let sd = sigma;
    if (method === "t") {
      let ss = 0;
      for (let i = 0; i < size; i += 1) ss += (sample[i] - xbar) ** 2;
      sd = Math.sqrt(ss / (size - 1));
    }
    const margin = (critical * sd) / Math.sqrt(size);
    const lower = xbar - margin;
    const upper = xbar + margin;
    out.push({ trial: startTrial + r, xbar, lower, upper, covers: lower <= mu && mu <= upper });
  }
  return out;
}

export interface CoverageSummary {
  total: number;
  covered: number;
  missed: number;
  rate: number;
  meanWidth: number;
}

export function summarizeCoverage(rows: readonly SimulatedInterval[]): CoverageSummary {
  let covered = 0;
  let widthSum = 0;
  for (const r of rows) {
    if (r.covers) covered += 1;
    widthSum += r.upper - r.lower;
  }
  const total = rows.length;
  return {
    total,
    covered,
    missed: total - covered,
    rate: total > 0 ? covered / total : Number.NaN,
    meanWidth: total > 0 ? widthSum / total : Number.NaN,
  };
}

/**
 * 覆盖比例的随机波动范围：覆盖次数 ~ B(R, 1−α)，
 * 比例的标准差 = √((1−α)α / R)。用于提示“模拟结果不会恰好等于 95%”。
 */
export function coverageRateSD(confidence: number, reps: number): number {
  if (!(reps >= 1)) return Number.NaN;
  return Math.sqrt((confidence * (1 - confidence)) / reps);
}

/** σ 已知时 z 区间的理论宽度 2·z_{α/2}·σ/√n（与样本无关） */
export function theoreticalZWidth(sigma: number, n: number, confidence: number): number {
  if (!(sigma > 0) || !(n >= 1)) return Number.NaN;
  return (2 * twoSidedCritical(confidence, null) * sigma) / Math.sqrt(n);
}
