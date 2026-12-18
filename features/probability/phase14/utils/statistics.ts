/**
 * 第 71—75 课的描述统计工具：全部由输入数据现算，不含任何固定结果。
 */

export function isFiniteNumber(value: number): boolean {
  return Number.isFinite(value);
}

export function sum(values: readonly number[]): number {
  let s = 0;
  for (const v of values) s += v;
  return s;
}

/** 样本均值 x̄ = Σx / n；空数组返回 NaN */
export function mean(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  return sum(values) / values.length;
}

/** 离差平方和 Σ(xᵢ − x̄)² */
export function sumSquaredDeviations(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const m = mean(values);
  let s = 0;
  for (const v of values) s += (v - m) ** 2;
  return s;
}

/** 样本方差 s² = Σ(xᵢ − x̄)² / (n − 1)；n < 2 时无定义，返回 NaN */
export function sampleVariance(values: readonly number[]): number {
  if (values.length < 2) return Number.NaN;
  return sumSquaredDeviations(values) / (values.length - 1);
}

export function sampleStd(values: readonly number[]): number {
  return Math.sqrt(sampleVariance(values));
}

/** 总体方差（分母 N） */
export function populationVariance(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  return sumSquaredDeviations(values) / values.length;
}

export function populationStd(values: readonly number[]): number {
  return Math.sqrt(populationVariance(values));
}

export function minOf(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  let m = values[0];
  for (const v of values) if (v < m) m = v;
  return m;
}

export function maxOf(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  let m = values[0];
  for (const v of values) if (v > m) m = v;
  return m;
}

export interface SampleSummary {
  n: number;
  mean: number;
  variance: number;
  std: number;
  min: number;
  max: number;
  sumSq: number;
}

export function summarize(values: readonly number[]): SampleSummary {
  const variance = sampleVariance(values);
  return {
    n: values.length,
    mean: mean(values),
    variance,
    std: Math.sqrt(variance),
    min: minOf(values),
    max: maxOf(values),
    sumSq: sumSquaredDeviations(values),
  };
}

export interface DeviationRow {
  index: number;
  value: number;
  deviation: number;
  squared: number;
}

/** 逐行计算 xᵢ − x̄ 与 (xᵢ − x̄)² */
export function deviationTable(values: readonly number[]): DeviationRow[] {
  const m = mean(values);
  return values.map((value, i) => {
    const deviation = value - m;
    return { index: i + 1, value, deviation, squared: deviation * deviation };
  });
}

/** 标准误 SE = σ / √n */
export function standardError(sigma: number, n: number): number {
  if (!(n >= 1)) return Number.NaN;
  return sigma / Math.sqrt(n);
}

export interface HistBin {
  lo: number;
  hi: number;
  center: number;
  count: number;
  /** 频率 / 组距，可与密度曲线叠加 */
  density: number;
}

/** 等宽直方图；区间外的数据不计入，density 以全部数据量为分母 */
export function histogram(values: readonly number[], lo: number, hi: number, bins: number): HistBin[] {
  const k = Math.max(1, Math.round(bins));
  const width = (hi - lo) / k;
  const out: HistBin[] = Array.from({ length: k }, (_, i) => ({
    lo: lo + i * width,
    hi: lo + (i + 1) * width,
    center: lo + (i + 0.5) * width,
    count: 0,
    density: 0,
  }));
  if (!(width > 0)) return out;
  for (const v of values) {
    if (!Number.isFinite(v) || v < lo || v > hi) continue;
    const idx = Math.min(k - 1, Math.floor((v - lo) / width));
    out[idx].count += 1;
  }
  const total = values.length;
  if (total > 0) {
    for (const bin of out) bin.density = bin.count / (total * width);
  }
  return out;
}

export function normalPdf(x: number, mu: number, sigma: number): number {
  if (!(sigma > 0)) return 0;
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function fmt(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return "—";
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return (rounded === 0 ? 0 : rounded).toFixed(digits);
}

export function fmtPct(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "—";
  return `${fmt(value * 100, digits)}%`;
}
