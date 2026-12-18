/**
 * 第 83 课：单因素方差分析（One-way ANOVA）。
 *
 *   SSB = Σ nᵢ (x̄ᵢ − x̄)²          组间平方和，df = k − 1
 *   SSW = Σᵢ Σⱼ (xᵢⱼ − x̄ᵢ)²      组内平方和，df = N − k
 *   SST = SSB + SSW
 *   F = MSB / MSW，P = P(F_{k−1, N−k} > F)
 *
 * 条件检查：每组 n ≥ 2；Brown–Forsythe（以中位数为中心的 Levene）检验方差齐性；
 * 最大 / 最小标准差之比；残差偏度（近似正态的粗略提示）。
 * 事后比较：Tukey HSD（学生化极差分布，Tukey–Kramer 处理不等样本量）。
 */
import { meanOf, medianOf, varianceOf } from "./data-input";
import { fCritical, fUpperTail, studentizedRangeCritical, studentizedRangeUpperTail } from "./statistical-distributions";

export interface AnovaGroupInput {
  name: string;
  values: readonly number[];
}

export interface AnovaGroupStat {
  name: string;
  n: number;
  mean: number;
  sd: number;
  /** nᵢ (x̄ᵢ − x̄)² */
  ssbPart: number;
  /** Σ (xᵢⱼ − x̄ᵢ)² */
  sswPart: number;
}

export interface AnovaCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export interface TukeyPair {
  a: string;
  b: string;
  diff: number;
  se: number;
  q: number;
  p: number;
  /** HSD 临界差 */
  hsd: number;
  significant: boolean;
}

export interface AnovaResult {
  ok: true;
  k: number;
  N: number;
  groups: AnovaGroupStat[];
  grandMean: number;
  ssb: number;
  ssw: number;
  sst: number;
  dfB: number;
  dfW: number;
  msb: number;
  msw: number;
  F: number;
  p: number;
  fCrit: number;
  reject: boolean;
  /** η² = SSB / SST：组间差异占总差异的比例 */
  etaSquared: number;
  checks: AnovaCheck[];
  levene: { F: number; p: number } | null;
  tukey: TukeyPair[];
  qCrit: number;
}

export interface AnovaError {
  ok: false;
  message: string;
}

function rawAnova(groups: readonly (readonly number[])[]) {
  const k = groups.length;
  const N = groups.reduce((s, g) => s + g.length, 0);
  let total = 0;
  for (const g of groups) for (const v of g) total += v;
  const grandMean = total / N;
  let ssb = 0;
  let ssw = 0;
  for (const g of groups) {
    const m = meanOf(g);
    ssb += g.length * (m - grandMean) ** 2;
    for (const v of g) ssw += (v - m) ** 2;
  }
  const dfB = k - 1;
  const dfW = N - k;
  const msb = ssb / dfB;
  const msw = ssw / dfW;
  return { k, N, grandMean, ssb, ssw, dfB, dfW, msb, msw, F: msb / msw };
}

/** Brown–Forsythe 方差齐性检验：对 |xᵢⱼ − 中位数ᵢ| 做单因素 ANOVA */
export function brownForsythe(groups: readonly (readonly number[])[]): { F: number; p: number } | null {
  if (groups.some((g) => g.length < 2)) return null;
  const dev = groups.map((g) => {
    const med = medianOf(g);
    return g.map((v) => Math.abs(v - med));
  });
  const r = rawAnova(dev);
  if (!(r.msw > 0)) return null;
  return { F: r.F, p: fUpperTail(r.F, r.dfB, r.dfW) };
}

/** posthoc = false 时跳过 Tukey HSD（数值积分较慢，批量模拟时不需要） */
export function oneWayAnova(input: readonly AnovaGroupInput[], alpha = 0.05, options: { posthoc?: boolean } = {}): AnovaResult | AnovaError {
  const posthoc = options.posthoc ?? true;
  if (input.length < 2) return { ok: false, message: "方差分析至少需要 2 组数据。" };
  const empty = input.find((g) => g.values.length === 0);
  if (empty) return { ok: false, message: `${empty.name} 没有数据，请至少输入 2 个产品长度。` };
  const tooSmall = input.find((g) => g.values.length < 2);
  if (tooSmall) return { ok: false, message: `${tooSmall.name} 只有 1 个数据，无法估计组内波动。每组至少需要 2 个数据。` };
  if (input.some((g) => g.values.some((v) => !Number.isFinite(v)))) return { ok: false, message: "数据中含有非法数值。" };
  if (!(alpha > 0 && alpha < 1)) return { ok: false, message: "显著性水平 α 必须在 0 与 1 之间。" };

  const values = input.map((g) => g.values);
  const r = rawAnova(values);
  if (r.dfW < 1) return { ok: false, message: "组内自由度 N − k 必须至少为 1，请增加样本。" };
  if (r.ssw === 0) {
    return {
      ok: false,
      message: "组内平方和 SSW = 0：每一组内部的数据完全相同，组内均方为 0，F 统计量无法计算（分母为 0）。真实生产数据不会没有波动，请检查录入。",
    };
  }

  const groups: AnovaGroupStat[] = input.map((g) => {
    const m = meanOf(g.values);
    let ss = 0;
    for (const v of g.values) ss += (v - m) ** 2;
    return {
      name: g.name,
      n: g.values.length,
      mean: m,
      sd: Math.sqrt(varianceOf(g.values)),
      ssbPart: g.values.length * (m - r.grandMean) ** 2,
      sswPart: ss,
    };
  });

  const p = fUpperTail(r.F, r.dfB, r.dfW);
  const fCrit = fCritical(alpha, r.dfB, r.dfW);
  const sst = r.ssb + r.ssw;

  // 条件检查
  const checks: AnovaCheck[] = [];
  const sds = groups.map((g) => g.sd);
  const minSd = Math.min(...sds);
  const maxSd = Math.max(...sds);
  const ratio = minSd > 0 ? maxSd / minSd : Infinity;
  checks.push({
    label: "观测独立",
    ok: true,
    detail: "无法从数字本身检验，需要由抽样设计保证：每件产品只测一次、各工艺的产品互不影响。",
  });
  const levene = brownForsythe(values);
  checks.push({
    label: "各组方差大致相等",
    ok: ratio <= 2 && (levene === null || levene.p > 0.05),
    detail:
      `最大 / 最小标准差 = ${Number.isFinite(ratio) ? Math.round(ratio * 100) / 100 : "∞"}（经验上 ≤ 2 可接受）` +
      (levene ? `；Brown–Forsythe 方差齐性检验 F = ${Math.round(levene.F * 1000) / 1000}，P = ${levene.p < 1e-4 ? levene.p.toExponential(2) : Math.round(levene.p * 10000) / 10000}` : "") +
      (ratio > 2 || (levene && levene.p <= 0.05) ? "。方差差异较大，可考虑 Welch ANOVA。" : "。"),
  });
  const residuals = input.flatMap((g, i) => g.values.map((v) => v - groups[i].mean));
  const rs = Math.sqrt(r.ssw / residuals.length);
  const skew = rs > 0 ? residuals.reduce((s, e) => s + (e / rs) ** 3, 0) / residuals.length : 0;
  checks.push({
    label: "残差近似正态",
    ok: Math.abs(skew) < 1,
    detail: `残差偏度 = ${Math.round(skew * 100) / 100}（|偏度| < 1 视为没有明显偏斜）。样本较小时检验能力有限，应结合残差图判断。`,
  });
  const minN = Math.min(...groups.map((g) => g.n));
  checks.push({
    label: "每组样本数量",
    ok: minN >= 5,
    detail: `最小组样本数 = ${minN}。${minN < 5 ? "样本很少，结论对正态与方差齐性条件更敏感。" : "样本数量可以接受。"}`,
  });

  // Tukey HSD（Tukey–Kramer）
  const k = input.length;
  const qCrit = posthoc ? studentizedRangeCritical(alpha, k, r.dfW) : Number.NaN;
  const tukey: TukeyPair[] = [];
  for (let i = 0; posthoc && i < k; i += 1) {
    for (let j = i + 1; j < k; j += 1) {
      const gi = groups[i];
      const gj = groups[j];
      const se = Math.sqrt((r.msw / 2) * (1 / gi.n + 1 / gj.n));
      const diff = gi.mean - gj.mean;
      const q = Math.abs(diff) / se;
      const pq = studentizedRangeUpperTail(q, k, r.dfW);
      tukey.push({ a: gi.name, b: gj.name, diff, se, q, p: pq, hsd: qCrit * se, significant: pq <= alpha });
    }
  }

  return {
    ok: true,
    k: r.k,
    N: r.N,
    groups,
    grandMean: r.grandMean,
    ssb: r.ssb,
    ssw: r.ssw,
    sst,
    dfB: r.dfB,
    dfW: r.dfW,
    msb: r.msb,
    msw: r.msw,
    F: r.F,
    p,
    fCrit,
    reject: p <= alpha,
    etaSquared: r.ssb / sst,
    checks,
    levene,
    tukey,
    qCrit,
  };
}

/** 多次两两 t 检验时，至少犯一次第一类错误的概率（各检验独立时的近似） */
export function familywiseError(alpha: number, comparisons: number): number {
  return 1 - (1 - alpha) ** comparisons;
}
