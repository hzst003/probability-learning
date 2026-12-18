/**
 * 第 81 课：单样本均值检验。
 *
 * z 检验（σ 已知）：z = (x̄ − μ₀) / (σ/√n)，参照 N(0, 1)
 * t 检验（σ 未知）：t = (x̄ − μ₀) / (s/√n)，参照 t(n − 1)
 */
import { normal, type Rng } from "../../phase14/utils/random";
import {
  directionalCritical,
  directionalPValue,
  refQuantile,
  texNum,
  type CriticalValues,
  type TestDirection,
} from "./statistical-distributions";

export interface OneSampleInput {
  mu0: number;
  xbar: number;
  /** 样本标准差 s（σ 未知时使用） */
  s: number;
  /** 总体标准差 σ（σ 已知时使用） */
  sigma: number;
  sigmaKnown: boolean;
  n: number;
  alpha: number;
  direction: TestDirection;
}

export interface OneSampleResult {
  ok: true;
  method: "z" | "t";
  df: number | null;
  diff: number;
  /** 计算标准误所用的标准差（σ 或 s） */
  sd: number;
  se: number;
  stat: number;
  p: number;
  critical: CriticalValues;
  reject: boolean;
  /** (1 − α) 双侧置信区间 */
  ci: [number, number];
  /** 标准化效应量 d = (x̄ − μ₀) / sd */
  effect: number;
  /** 小样本 t 检验的提醒 */
  warnings: string[];
}

export interface TestError {
  ok: false;
  message: string;
}

export function validateOneSample(input: OneSampleInput): string | null {
  const { mu0, xbar, s, sigma, sigmaKnown, n, alpha } = input;
  if (!Number.isFinite(mu0)) return "标准长度 μ₀ 必须是有限数字。";
  if (!Number.isFinite(xbar)) return "样本平均长度 x̄ 必须是有限数字。";
  if (!Number.isInteger(n) || n < 1) return "样本数量 n 必须是正整数。";
  if (sigmaKnown) {
    if (!Number.isFinite(sigma) || sigma <= 0) return "总体标准差 σ 必须大于 0。";
  } else {
    if (n < 2) return "σ 未知时使用 t 检验，需要 n ≥ 2（自由度 n − 1 ≥ 1）。";
    if (!Number.isFinite(s) || s < 0) return "样本标准差 s 不能为负数。";
    if (s === 0) return "样本标准差 s = 0：所有产品长度完全相同，标准误为 0，t 统计量无法计算。请检查数据是否录入错误。";
  }
  if (!(alpha > 0 && alpha < 1)) return "显著性水平 α 必须在 0 与 1 之间。";
  return null;
}

export function oneSampleTest(input: OneSampleInput): OneSampleResult | TestError {
  const message = validateOneSample(input);
  if (message) return { ok: false, message };
  const { mu0, xbar, s, sigma, sigmaKnown, n, alpha, direction } = input;
  const df = sigmaKnown ? null : n - 1;
  const sd = sigmaKnown ? sigma : s;
  const se = sd / Math.sqrt(n);
  const diff = xbar - mu0;
  const stat = diff / se;
  const p = directionalPValue(stat, direction, df);
  const critical = directionalCritical(alpha, direction, df);
  const half = refQuantile(1 - alpha / 2, df) * se;
  const warnings: string[] = [];
  if (!sigmaKnown && n < 30) {
    warnings.push(`样本数量 n = ${n} 较小：t 检验要求产品长度总体近似服从正态分布，且没有明显异常值。`);
  }
  if (sigmaKnown && n < 30) {
    warnings.push(`样本数量 n = ${n} 较小：z 检验要求总体近似正态；若分布明显偏斜，x̄ 不一定近似正态。`);
  }
  return {
    ok: true,
    method: sigmaKnown ? "z" : "t",
    df,
    diff,
    sd,
    se,
    stat,
    p,
    critical,
    reject: p <= alpha,
    ci: [xbar - half, xbar + half],
    effect: diff / sd,
    warnings,
  };
}

export interface OneSampleStep {
  title: string;
  tex: string;
}

/** 逐步计算（KaTeX），全部由输入实时生成 */
export function oneSampleSteps(input: OneSampleInput, res: OneSampleResult): OneSampleStep[] {
  const { mu0, xbar, n, alpha, direction } = input;
  const sym = res.method;
  const sdSym = res.method === "z" ? "\\sigma" : "s";
  const dist = res.df === null ? "Z" : `T_{${res.df}}`;
  const st = texNum(res.stat, 3);
  const tail =
    direction === "right"
      ? `P(${dist}\\ge ${st})`
      : direction === "left"
        ? `P(${dist}\\le ${st})`
        : `2\\,P(${dist}\\ge ${texNum(Math.abs(res.stat), 3)})`;
  const crit =
    direction === "two"
      ? `\\pm${texNum(res.critical.upper ?? Number.NaN, 4)}`
      : texNum((direction === "right" ? res.critical.upper : res.critical.lower) ?? Number.NaN, 4);
  return [
    { title: "差异", tex: `\\bar x-\\mu_0=${texNum(xbar)}-${texNum(mu0)}=${texNum(res.diff)}` },
    {
      title: "标准误",
      tex: `\\mathrm{SE}=\\dfrac{${sdSym}}{\\sqrt n}=\\dfrac{${texNum(res.sd)}}{\\sqrt{${n}}}=${texNum(res.se, 5)}`,
    },
    { title: "统计量", tex: `${sym}=\\dfrac{${texNum(res.diff)}}{${texNum(res.se, 5)}}=${texNum(res.stat, 4)}` },
    {
      title: "参考分布",
      tex: res.df === null ? "H_0\\text{ 成立时 }Z\\sim N(0,1)" : `H_0\\text{ 成立时 }T\\sim t(n-1)=t(${res.df})`,
    },
    { title: "P 值", tex: `P=${tail}=${texNum(res.p, 6)}` },
    { title: "临界值", tex: `\\alpha=${texNum(alpha, 3)}\\ \\Rightarrow\\ \\text{临界值 }${crit}` },
    {
      title: "决策",
      tex: `P=${texNum(res.p, 6)}\\ ${res.reject ? "\\le" : ">"}\\ \\alpha=${texNum(alpha, 3)}\\ \\Rightarrow\\ ${res.reject ? "\\text{拒绝 }H_0" : "\\text{不拒绝 }H_0"}`,
    },
  ];
}

/** 用通俗语言给出结论（不把“不拒绝”说成“证明符合”） */
export function oneSampleConclusion(input: OneSampleInput, res: OneSampleResult): string {
  const pct = `${Math.round(input.alpha * 1000) / 10}%`;
  const target = `${input.mu0} mm`;
  const dirText =
    input.direction === "two" ? `偏离 ${target}` : input.direction === "right" ? `大于 ${target}` : `小于 ${target}`;
  if (res.reject) {
    return `样本提供了足够的证据：在 ${pct} 的显著性水平下，可以认为产品总体平均长度${dirText}。差异估计为 ${Math.round(res.diff * 1000) / 1000} mm，这个差异在生产上是否重要，还要结合公差要求判断。`;
  }
  return `目前样本提供的证据不足以在 ${pct} 的显著性水平下认定产品平均长度${dirText}。注意：不拒绝原假设不代表证明了产品完全符合标准，只是“证据还不够”。`;
}

export interface NullSimulation {
  reps: number;
  /** 模拟中统计量至少和观测值一样极端的比例（模拟 P 值） */
  extremeRate: number;
  /** 模拟中落入拒绝域的比例（模拟第一类错误率） */
  rejectRate: number;
  stats: number[];
}

/**
 * 在 H₀ 成立（μ = μ₀）且总体为正态的假设下重复抽样，
 * 用于与理论 P 值、理论 α 对照（模拟结果，有随机误差）。
 */
export function simulateUnderNull(input: OneSampleInput, res: OneSampleResult, reps: number, rng: Rng): NullSimulation {
  const n = Math.min(input.n, 2000);
  const sigmaTrue = res.sd;
  const stats: number[] = [];
  let extreme = 0;
  let rejected = 0;
  const sample = new Array<number>(n);
  for (let r = 0; r < reps; r += 1) {
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      sample[i] = normal(input.mu0, sigmaTrue, rng);
      sum += sample[i];
    }
    const m = sum / n;
    let sd = input.sigma;
    if (!input.sigmaKnown) {
      let ss = 0;
      for (let i = 0; i < n; i += 1) ss += (sample[i] - m) ** 2;
      sd = Math.sqrt(ss / (n - 1));
    }
    const stat = (m - input.mu0) / (sd / Math.sqrt(n));
    stats.push(stat);
    const isExtreme =
      input.direction === "right" ? stat >= res.stat : input.direction === "left" ? stat <= res.stat : Math.abs(stat) >= Math.abs(res.stat);
    if (isExtreme) extreme += 1;
    const c = res.critical;
    if ((c.lower !== null && stat <= c.lower) || (c.upper !== null && stat >= c.upper)) rejected += 1;
  }
  return { reps, extremeRate: extreme / reps, rejectRate: rejected / reps, stats };
}
