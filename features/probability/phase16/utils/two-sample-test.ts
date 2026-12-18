/**
 * 第 82 课：独立双样本均值比较。
 *
 * Welch t 检验（默认，不假设等方差）：
 *   t = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂)
 *   ν = (s₁²/n₁ + s₂²/n₂)² / [ (s₁²/n₁)²/(n₁−1) + (s₂²/n₂)²/(n₂−1) ]   （Welch–Satterthwaite）
 * 合并方差 t 检验（仅作对照，假设等方差）：
 *   s_p² = [(n₁−1)s₁² + (n₂−1)s₂²] / (n₁+n₂−2)，df = n₁+n₂−2
 */
import { meanOf, varianceOf } from "./data-input";
import {
  directionalCritical,
  directionalPValue,
  tQuantile,
  texNum,
  type CriticalValues,
  type TestDirection,
} from "./statistical-distributions";

export interface GroupSummary {
  n: number;
  mean: number;
  /** 样本标准差 */
  sd: number;
}

export function summarizeGroup(values: readonly number[]): GroupSummary {
  return { n: values.length, mean: meanOf(values), sd: Math.sqrt(varianceOf(values)) };
}

export interface TwoSampleInput {
  a: GroupSummary;
  b: GroupSummary;
  alpha: number;
  direction: TestDirection;
  /** 置信区间水平，默认 0.95 */
  confidence?: number;
}

export interface TwoSampleResult {
  ok: true;
  diff: number;
  varA: number;
  varB: number;
  se: number;
  t: number;
  df: number;
  p: number;
  critical: CriticalValues;
  reject: boolean;
  confidence: number;
  ci: [number, number];
  tCrit: number;
  /** 对照：合并方差 t 检验 */
  pooled: { sp: number; se: number; t: number; df: number; p: number } | null;
  /** 效应量：Cohen's d（用两组方差的平均作分母） */
  cohenD: number;
  /** 方差比（大 / 小） */
  varianceRatio: number;
  warnings: string[];
}

export interface TwoSampleError {
  ok: false;
  message: string;
}

export function welchDf(varA: number, nA: number, varB: number, nB: number): number {
  const ua = varA / nA;
  const ub = varB / nB;
  return (ua + ub) ** 2 / ((ua * ua) / (nA - 1) + (ub * ub) / (nB - 1));
}

export function welchTest(input: TwoSampleInput): TwoSampleResult | TwoSampleError {
  const { a, b, alpha, direction } = input;
  const confidence = input.confidence ?? 0.95;
  if (a.n === 0 || b.n === 0) return { ok: false, message: "两组都必须有数据：请为生产线 A 和 B 输入产品长度。" };
  if (a.n < 2 || b.n < 2) return { ok: false, message: "每组至少需要 2 个数据才能计算样本标准差（自由度 n − 1 ≥ 1）。" };
  if (![a.mean, b.mean, a.sd, b.sd].every(Number.isFinite)) return { ok: false, message: "数据中含有非法数值，请检查输入。" };
  if (!(alpha > 0 && alpha < 1)) return { ok: false, message: "显著性水平 α 必须在 0 与 1 之间。" };
  const varA = a.sd ** 2;
  const varB = b.sd ** 2;
  if (varA === 0 && varB === 0) {
    return {
      ok: false,
      message: "两组数据的样本标准差都为 0（每组内部长度完全相同），标准误为 0，t 统计量无法计算。真实测量数据几乎不可能如此，请检查录入。",
    };
  }
  const warnings: string[] = [];
  if (varA === 0 || varB === 0) warnings.push("有一组的样本标准差为 0：该组内部没有波动，Welch 自由度会退化为另一组的 n − 1，请确认数据无误。");
  if (a.n < 15 || b.n < 15) warnings.push("有一组样本数量小于 15：t 检验依赖总体近似正态，请检查数据是否有明显偏斜或异常值。");

  const diff = a.mean - b.mean;
  const se = Math.sqrt(varA / a.n + varB / b.n);
  const t = diff / se;
  const df = welchDf(varA, a.n, varB, b.n);
  const p = directionalPValue(t, direction, df);
  const critical = directionalCritical(alpha, direction, df);
  const tCrit = tQuantile(1 - (1 - confidence) / 2, df);

  const dfPooled = a.n + b.n - 2;
  const sp = Math.sqrt(((a.n - 1) * varA + (b.n - 1) * varB) / dfPooled);
  const sePooled = sp * Math.sqrt(1 / a.n + 1 / b.n);
  const pooled =
    sePooled > 0
      ? { sp, se: sePooled, t: diff / sePooled, df: dfPooled, p: directionalPValue(diff / sePooled, direction, dfPooled) }
      : null;

  const varianceRatio = Math.max(varA, varB) / Math.min(varA, varB);
  if (Number.isFinite(varianceRatio) && varianceRatio > 4) {
    warnings.push(`两组方差相差 ${Math.round(varianceRatio * 10) / 10} 倍：这正是应使用 Welch 检验、而不是合并方差 t 检验的情形。`);
  }

  return {
    ok: true,
    diff,
    varA,
    varB,
    se,
    t,
    df,
    p,
    critical,
    reject: p <= alpha,
    confidence,
    ci: [diff - tCrit * se, diff + tCrit * se],
    tCrit,
    pooled,
    cohenD: diff / Math.sqrt((varA + varB) / 2),
    varianceRatio,
    warnings,
  };
}

export interface TwoSampleStep {
  title: string;
  tex: string;
}

export function welchSteps(input: TwoSampleInput, r: TwoSampleResult): TwoSampleStep[] {
  const { a, b } = input;
  const ua = r.varA / a.n;
  const ub = r.varB / b.n;
  return [
    { title: "均值差", tex: `\\bar x_1-\\bar x_2=${texNum(a.mean)}-${texNum(b.mean)}=${texNum(r.diff)}` },
    {
      title: "各组方差 / n",
      tex: `\\dfrac{s_1^2}{n_1}=\\dfrac{${texNum(a.sd)}^2}{${a.n}}=${texNum(ua, 6)},\\quad \\dfrac{s_2^2}{n_2}=\\dfrac{${texNum(b.sd)}^2}{${b.n}}=${texNum(ub, 6)}`,
    },
    { title: "标准误", tex: `\\mathrm{SE}=\\sqrt{${texNum(ua, 6)}+${texNum(ub, 6)}}=${texNum(r.se, 5)}` },
    { title: "t 统计量", tex: `t=\\dfrac{${texNum(r.diff)}}{${texNum(r.se, 5)}}=${texNum(r.t, 4)}` },
    {
      title: "Welch 自由度",
      tex: `\\nu=\\dfrac{(${texNum(ua, 6)}+${texNum(ub, 6)})^2}{\\frac{${texNum(ua, 6)}^2}{${a.n - 1}}+\\frac{${texNum(ub, 6)}^2}{${b.n - 1}}}=${texNum(r.df, 2)}`,
    },
    { title: "P 值", tex: `P=${input.direction === "two" ? `2\\,P(T_{\\nu}\\ge ${texNum(Math.abs(r.t), 3)})` : input.direction === "right" ? `P(T_{\\nu}\\ge ${texNum(r.t, 3)})` : `P(T_{\\nu}\\le ${texNum(r.t, 3)})`}=${texNum(r.p, 6)}` },
    {
      title: `${Math.round(r.confidence * 100)}% 置信区间`,
      tex: `${texNum(r.diff)}\\pm ${texNum(r.tCrit, 4)}\\times${texNum(r.se, 5)}=[${texNum(r.ci[0])},\\ ${texNum(r.ci[1])}]`,
    },
  ];
}
