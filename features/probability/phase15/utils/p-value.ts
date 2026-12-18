/**
 * 第 80 课：P 值的逐步计算与决策案例。
 */
import { criticalValues, pValue, type TestDirection } from "./hypothesis-testing";

export interface PValueStep {
  title: string;
  /** KaTeX 源码 */
  tex: string;
}

function num(v: number, d = 4): string {
  if (!Number.isFinite(v)) return "\\text{—}";
  const r = Math.round(v * 10 ** d) / 10 ** d;
  return String(r === 0 ? 0 : r);
}

/**
 * 生成 z 或 t 检验 P 值的逐步计算（全部由输入实时算出）。
 * df 为 null 时为 z 检验。
 */
export function pValueSteps(
  mu0: number,
  xbar: number,
  sd: number,
  n: number,
  alpha: number,
  direction: TestDirection,
  df: number | null,
): { steps: PValueStep[]; stat: number; p: number; reject: boolean } {
  const diff = xbar - mu0;
  const se = sd / Math.sqrt(n);
  const stat = diff / se;
  const p = pValue(stat, direction, df);
  const reject = p <= alpha;
  const sym = df === null ? "z" : "t";
  const sdSym = df === null ? "\\sigma" : "s";
  const dist = df === null ? "Z" : `T_{${df}}`;
  const tail =
    direction === "right"
      ? `P(${dist}\\ge ${num(stat, 3)})`
      : direction === "left"
        ? `P(${dist}\\le ${num(stat, 3)})`
        : `2\\,P(${dist}\\ge ${num(Math.abs(stat), 3)})`;
  const crit = criticalValues(alpha, direction, df);
  const critText =
    direction === "two"
      ? `\\pm${num(crit.upper ?? Number.NaN, 4)}`
      : num((direction === "right" ? crit.upper : crit.lower) ?? Number.NaN, 4);
  const steps: PValueStep[] = [
    { title: "差异", tex: `\\bar x-\\mu_0=${num(xbar, 4)}-${num(mu0, 4)}=${num(diff, 4)}` },
    { title: "标准误", tex: `\\mathrm{SE}=\\dfrac{${sdSym}}{\\sqrt n}=\\dfrac{${num(sd, 4)}}{\\sqrt{${n}}}=${num(se, 5)}` },
    { title: "检验统计量", tex: `${sym}=\\dfrac{${num(diff, 4)}}{${num(se, 5)}}=${num(stat, 4)}` },
    { title: "P 值", tex: `P=${tail}=${num(p, 6)}` },
    {
      title: "比较",
      tex: `P=${num(p, 6)}\\ ${reject ? "\\le" : ">"}\\ \\alpha=${num(alpha, 2)}\\quad(\\text{临界值 }${critText})`,
    },
    { title: "结论", tex: reject ? "\\text{拒绝 }H_0" : "\\text{不拒绝 }H_0" },
  ];
  return { steps, stat, p, reject };
}

export interface DecisionCase {
  p: number;
  alpha: number;
  reject: boolean;
}

/** P ≤ α 拒绝 H₀，否则不拒绝 */
export function decide(p: number, alpha: number): boolean {
  return Number.isFinite(p) && Number.isFinite(alpha) && p <= alpha;
}

export const DECISION_CASES: DecisionCase[] = [
  [0.001, 0.05],
  [0.02, 0.05],
  [0.08, 0.05],
  [0.08, 0.1],
].map(([p, alpha]) => ({ p, alpha, reject: decide(p, alpha) }));
