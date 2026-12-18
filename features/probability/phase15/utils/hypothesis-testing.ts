/**
 * 第 79—80 课：单样本均值检验（z 检验 / t 检验）、P 值、拒绝域与重复模拟。
 *
 * z 检验（σ 已知）：z = (x̄ − μ₀) / (σ/√n)，参照 N(0,1)
 * t 检验（σ 未知）：t = (x̄ − μ₀) / (s/√n)，参照 t(n − 1)
 */
import { normal, type Rng } from "../../phase14/utils/random";
import {
  normalUpperTail,
  refCdf,
  refQuantile,
  refUpperTail,
  scaledChiPdf,
  standardCdf,
} from "./distributions";

/** 检验方向：left 为 H₁: μ < μ₀，right 为 H₁: μ > μ₀，two 为 H₁: μ ≠ μ₀ */
export type TestDirection = "left" | "right" | "two";
export type TestMethod = "z" | "t";

export const DIRECTION_LABEL: Record<TestDirection, string> = {
  left: "左侧检验",
  right: "右侧检验",
  two: "双侧检验",
};

export function alternativeSymbol(direction: TestDirection): string {
  return direction === "left" ? "<" : direction === "right" ? ">" : "\\neq";
}

/** P 值：在 H₀ 成立时，得到当前统计量或更极端结果的概率 */
export function pValue(stat: number, direction: TestDirection, df: number | null): number {
  if (!Number.isFinite(stat)) {
    if (Number.isNaN(stat)) return Number.NaN;
    if (direction === "two") return 0;
    return (direction === "right") === stat > 0 ? 0 : 1;
  }
  if (direction === "right") return refUpperTail(stat, df);
  if (direction === "left") return refCdf(stat, df);
  return Math.min(1, 2 * refUpperTail(Math.abs(stat), df));
}

export interface CriticalValues {
  /** 左侧临界值（统计量 ≤ lower 时拒绝），不存在时为 null */
  lower: number | null;
  /** 右侧临界值（统计量 ≥ upper 时拒绝），不存在时为 null */
  upper: number | null;
}

export function criticalValues(alpha: number, direction: TestDirection, df: number | null): CriticalValues {
  if (!(alpha > 0 && alpha < 1)) return { lower: null, upper: null };
  if (direction === "right") return { lower: null, upper: refQuantile(1 - alpha, df) };
  if (direction === "left") return { lower: refQuantile(alpha, df), upper: null };
  const c = refQuantile(1 - alpha / 2, df);
  return { lower: -c, upper: c };
}

export function inRejectionRegion(stat: number, crit: CriticalValues): boolean {
  if (Number.isNaN(stat)) return false;
  return (crit.lower !== null && stat <= crit.lower) || (crit.upper !== null && stat >= crit.upper);
}

export interface TestInput {
  mu0: number;
  xbar: number;
  /** σ 已知时为 σ，否则为样本标准差 s */
  sd: number;
  n: number;
  alpha: number;
  direction: TestDirection;
  sigmaKnown: boolean;
}

export interface TestResult {
  ok: true;
  method: TestMethod;
  df: number | null;
  diff: number;
  se: number;
  stat: number;
  p: number;
  critical: CriticalValues;
  reject: boolean;
}

export interface TestError {
  ok: false;
  message: string;
}

export function validateTestInput(input: TestInput): string | null {
  const { mu0, xbar, sd, n, alpha, sigmaKnown } = input;
  if (!Number.isFinite(mu0)) return "原假设均值 μ₀ 必须是有限数字。";
  if (!Number.isFinite(xbar)) return "样本均值必须是有限数字。";
  if (!Number.isFinite(sd) || sd <= 0) return sigmaKnown ? "总体标准差 σ 必须大于 0。" : "样本标准差 s 必须大于 0。";
  if (!Number.isInteger(n) || n < 1) return "样本数量 n 必须是正整数。";
  if (!sigmaKnown && n < 2) return "t 检验需要 n ≥ 2（自由度 n − 1 ≥ 1）。";
  if (!(alpha > 0 && alpha < 1)) return "显著性水平 α 必须在 0 与 1 之间。";
  return null;
}

export function runTest(input: TestInput): TestResult | TestError {
  const message = validateTestInput(input);
  if (message) return { ok: false, message };
  const { mu0, xbar, sd, n, alpha, direction, sigmaKnown } = input;
  const df = sigmaKnown ? null : n - 1;
  const se = sd / Math.sqrt(n);
  const diff = xbar - mu0;
  const stat = diff / se;
  const p = pValue(stat, direction, df);
  const critical = criticalValues(alpha, direction, df);
  // 判断规则：P ≤ α 拒绝 H₀（与“统计量落入拒绝域”等价）
  return { ok: true, method: sigmaKnown ? "z" : "t", df, diff, se, stat, p, critical, reject: p <= alpha };
}

/** 由样本数据直接检验；sigma 为 null 时用样本标准差做 t 检验 */
export function testFromSample(
  sample: readonly number[],
  mu0: number,
  sigma: number | null,
  alpha: number,
  direction: TestDirection,
): (TestResult & { xbar: number; s: number }) | TestError {
  const n = sample.length;
  if (n === 0) return { ok: false, message: "样本为空。" };
  let sum = 0;
  for (const v of sample) sum += v;
  const xbar = sum / n;
  let ss = 0;
  for (const v of sample) ss += (v - xbar) ** 2;
  const s = n >= 2 ? Math.sqrt(ss / (n - 1)) : Number.NaN;
  const res = runTest({ mu0, xbar, sd: sigma ?? s, n, alpha, direction, sigmaKnown: sigma !== null });
  return res.ok ? { ...res, xbar, s } : res;
}

export interface SimulatedTest {
  trial: number;
  xbar: number;
  stat: number;
  p: number;
  reject: boolean;
}

/** 从 N(μ_true, σ²) 重复抽样并检验 H₀: μ = μ₀ */
export function simulateTests(
  muTrue: number,
  mu0: number,
  sigma: number,
  n: number,
  alpha: number,
  direction: TestDirection,
  method: TestMethod,
  reps: number,
  rng: Rng,
): SimulatedTest[] {
  const size = Math.max(method === "t" ? 2 : 1, Math.floor(n));
  const df = method === "t" ? size - 1 : null;
  const out: SimulatedTest[] = [];
  const sample = new Array<number>(size);
  for (let r = 0; r < Math.max(0, Math.floor(reps)); r += 1) {
    let sum = 0;
    for (let i = 0; i < size; i += 1) {
      sample[i] = normal(muTrue, sigma, rng);
      sum += sample[i];
    }
    const xbar = sum / size;
    let sd = sigma;
    if (method === "t") {
      let ss = 0;
      for (let i = 0; i < size; i += 1) ss += (sample[i] - xbar) ** 2;
      sd = Math.sqrt(ss / (size - 1));
    }
    const stat = (xbar - mu0) / (sd / Math.sqrt(size));
    const p = pValue(stat, direction, df);
    out.push({ trial: r + 1, xbar, stat, p, reject: p <= alpha });
  }
  return out;
}

/**
 * 理论拒绝概率 P(拒绝 H₀ | μ = μ_true)。
 * μ_true = μ₀ 时等于 α（第一类错误概率）；μ_true ≠ μ₀ 时为检验功效 1 − β。
 *
 * z 检验：δ = (μ_true − μ₀)/(σ/√n)，例如右侧为 P(Z > z_α − δ)。
 * t 检验：T = (Z + δ)/S，S = √(V/ν)，V ~ χ²(ν)，对 S 做数值积分（非中心 t 分布）：
 *   右侧 P(T ≥ c) = E[ P(Z ≥ cS − δ) ]。
 */
export function theoreticalRejectionProb(
  muTrue: number,
  mu0: number,
  sigma: number,
  n: number,
  alpha: number,
  direction: TestDirection,
  method: TestMethod,
): number {
  if (!(sigma > 0) || !(n >= 1) || !(alpha > 0 && alpha < 1)) return Number.NaN;
  if (method === "t" && n < 2) return Number.NaN;
  const delta = (muTrue - mu0) / (sigma / Math.sqrt(n));
  const df = method === "t" ? n - 1 : null;
  const crit = criticalValues(alpha, direction, df);

  const conditional = (s: number) => {
    let prob = 0;
    if (crit.upper !== null) prob += normalUpperTail(crit.upper * s - delta);
    if (crit.lower !== null) prob += standardCdf(crit.lower * s - delta);
    return prob;
  };

  if (df === null) return conditional(1);

  const sMax = Math.sqrt((df + 15 * Math.sqrt(2 * df) + 40) / df);
  const steps = 4000;
  const h = sMax / steps;
  let acc = 0;
  for (let i = 0; i <= steps; i += 1) {
    const s = i === 0 ? 1e-12 : i * h;
    const w = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
    acc += w * scaledChiPdf(s, df) * conditional(s);
  }
  return Math.min(1, Math.max(0, (acc * h) / 3));
}
