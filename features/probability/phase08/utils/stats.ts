/**
 * 第 41—45 课（数学期望、方差与标准差）共用的计算与模拟工具。
 *
 * 设计约定：
 * - 全部是纯函数，不依赖 React；本文件不引用项目里的其他模块，便于脚本独立验证。
 * - 所有函数对任何输入都返回有限数字（不出现 NaN / Infinity）。
 * - 随机数发生器 `Rng` 由调用方传入：渲染期间只能使用 `createRng(seed)` 生成的确定性随机数，
 *   真正的“随机”（Math.random）只能在点击按钮等事件处理函数里通过 `randomSeed()` 获取。
 * - 方差、标准差一律使用「总体」定义（分母为 N），与课程讲解一致。
 */

export type Rng = () => number;

/** 概率之和与 1 的容差 */
export const PROB_TOLERANCE = 1e-9;

/* ------------------------------------------------------------------ */
/* 基础工具                                                             */
/* ------------------------------------------------------------------ */

export function safe(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/** 修约到指定小数位，消除 0.1+0.2=0.30000000000000004 之类的浮点显示误差 */
export function roundTo(value: number, digits = 6): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const factor = 10 ** digits;
  const rounded = Math.round((value + Number.EPSILON * Math.sign(value)) * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

/** 显示数字：非有限数显示为“—”，避免出现 -0 */
export function fmt(value: number, digits = 2): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  const rounded = roundTo(value, digits);
  return (rounded === 0 ? 0 : rounded).toFixed(digits);
}

export interface NiceAxis {
  domain: [number, number];
  ticks: number[];
  /** 刻度间隔 */
  step: number;
}

/** 生成“整齐”的坐标轴范围与刻度（1、2、5 × 10^k），避免出现 73、59、34 之类的怪刻度 */
export function niceAxis(low: number, high: number, targetTicks = 5): NiceAxis {
  const lo = Number.isFinite(low) ? low : 0;
  const hi = Number.isFinite(high) ? high : lo + 1;
  const span = hi - lo > 0 ? hi - lo : Math.max(Math.abs(lo) * 0.1, 1);
  const rough = span / Math.max(1, targetTicks - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  const factor = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10;
  const step = factor * magnitude;
  const start = Math.floor(lo / step + 1e-9) * step;
  const end = Math.ceil(hi / step - 1e-9) * step;
  const ticks: number[] = [];
  const count = Math.min(60, Math.round((end - start) / step));
  for (let i = 0; i <= count; i += 1) {
    ticks.push(roundTo(start + i * step, 10));
  }
  return { domain: [roundTo(start, 10), roundTo(end, 10)], ticks, step };
}

/** 带正负号的显示，例如 +2.50、−4.00 */
export function fmtSigned(value: number, digits = 2): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  const rounded = roundTo(value, digits);
  if (rounded === 0) {
    return (0).toFixed(digits);
  }
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(digits)}`;
}

export function fmtPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return `${fmt(value * 100, digits)}%`;
}

/** 确定性随机数（mulberry32）：同一个 seed 永远产生同一串数 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 真正的随机种子。只能在事件处理函数里调用（不能在渲染期间调用）。 */
export function randomSeed(): number {
  return Math.floor(Math.random() * 4294967295);
}

/* ------------------------------------------------------------------ */
/* 离散型随机变量：分布列、期望、方差                                      */
/* ------------------------------------------------------------------ */

export interface Outcome {
  label: string;
  /** 随机变量 X 的取值（例如净收益，单位：元） */
  value: number;
  probability: number;
}

export function probabilitySum(outcomes: readonly { probability: number }[]): number {
  return outcomes.reduce((sum, o) => sum + safe(o.probability), 0);
}

/** 每个概率都在 [0,1] 内，并且总和等于 1 */
export function isValidDistribution(outcomes: readonly { probability: number }[]): boolean {
  if (outcomes.length === 0) {
    return false;
  }
  const eachOk = outcomes.every((o) => Number.isFinite(o.probability) && o.probability >= 0 && o.probability <= 1);
  return eachOk && Math.abs(probabilitySum(outcomes) - 1) <= PROB_TOLERANCE;
}

/** 每种结果对期望的贡献 x·P(X=x) */
export function contributions(outcomes: readonly Outcome[]): number[] {
  return outcomes.map((o) => safe(o.value) * safe(o.probability));
}

/** 离散型数学期望 E(X)=Σ x·P(X=x) */
export function expectation(outcomes: readonly Outcome[]): number {
  return contributions(outcomes).reduce((sum, c) => sum + c, 0);
}

/** 离散型方差 D(X)=Σ (x−E(X))²·P(X=x) */
export function discreteVariance(outcomes: readonly Outcome[]): number {
  const mu = expectation(outcomes);
  return outcomes.reduce((sum, o) => sum + (safe(o.value) - mu) ** 2 * safe(o.probability), 0);
}

/** 满足条件的结果的概率之和 */
export function probabilityWhere(outcomes: readonly Outcome[], predicate: (value: number) => boolean): number {
  return outcomes.reduce((sum, o) => (predicate(o.value) ? sum + safe(o.probability) : sum), 0);
}

/**
 * 联动调整整数百分比：把第 index 项改成 next，其余各项按原来的比例缩放，
 * 保证返回的各项都是 0~100 的整数，并且总和恰好等于 100。
 */
export function rebalancePercents(current: readonly number[], index: number, next: number): number[] {
  const count = current.length;
  if (count === 0) {
    return [];
  }
  if (count === 1) {
    return [100];
  }
  const target = Math.round(clamp(next, 0, 100));
  const remaining = 100 - target;
  const others = current.map((_, i) => i).filter((i) => i !== index);
  const otherSum = others.reduce((sum, i) => sum + Math.max(0, current[i]), 0);

  const result = current.map(() => 0);
  result[index] = target;

  const raw = others.map((i) => (otherSum > 0 ? (Math.max(0, current[i]) * remaining) / otherSum : remaining / others.length));
  const floors = raw.map((r) => Math.floor(r + 1e-9));
  let leftover = remaining - floors.reduce((sum, f) => sum + f, 0);
  const order = raw.map((r, k) => ({ k, frac: r - Math.floor(r + 1e-9) })).sort((a, b) => b.frac - a.frac);
  for (const { k } of order) {
    if (leftover <= 0) {
      break;
    }
    floors[k] += 1;
    leftover -= 1;
  }
  others.forEach((i, k) => {
    result[i] = floors[k];
  });
  return result;
}

/** 逆变换抽样：用 [0,1) 的均匀随机数 u 抽出结果的下标（按分布列的累计概率区间判断） */
export function drawIndex(u: number, probabilities: readonly number[]): number {
  if (probabilities.length === 0) {
    return -1;
  }
  const x = clamp(u, 0, 1 - 1e-12);
  let cumulative = 0;
  for (let i = 0; i < probabilities.length; i += 1) {
    cumulative += safe(probabilities[i]);
    if (x < cumulative) {
      return i;
    }
  }
  return probabilities.length - 1;
}

/** 生成 count 个 [0,1) 均匀随机数 */
export function uniformDraws(count: number, rng: Rng): number[] {
  const n = Math.max(0, Math.floor(safe(count)));
  return Array.from({ length: n }, () => rng());
}

export interface SimulationResult {
  /** 每一次的结果下标 */
  indices: number[];
  /** 每一次的取值（例如实际收益） */
  values: number[];
  /** 每种结果出现的次数 */
  counts: number[];
  total: number;
  mean: number;
}

/** 取前 n 个均匀随机数，按分布列抽样，并统计总和、平均值与各结果出现次数 */
export function simulateOutcomes(uniforms: readonly number[], n: number, outcomes: readonly Outcome[]): SimulationResult {
  const count = Math.min(Math.max(0, Math.floor(safe(n))), uniforms.length);
  const probs = outcomes.map((o) => o.probability);
  const indices: number[] = [];
  const values: number[] = [];
  const counts = outcomes.map(() => 0);
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const k = drawIndex(uniforms[i], probs);
    indices.push(k);
    const v = k >= 0 ? outcomes[k].value : 0;
    values.push(v);
    if (k >= 0) {
      counts[k] += 1;
    }
    total += v;
  }
  return { indices, values, counts, total, mean: count > 0 ? total / count : 0 };
}

/** 累计平均数列：第 i 项 = 前 i 次的平均值 */
export function runningMeans(values: readonly number[]): number[] {
  const result: number[] = [];
  let sum = 0;
  values.forEach((v, i) => {
    sum += safe(v);
    result.push(sum / (i + 1));
  });
  return result;
}

export interface SeriesPoint {
  n: number;
  avg: number;
}

/**
 * 把累计平均数列抽稀成适合画图的点：前 60 次逐次保留，之后按等比间隔取点，总点数不超过 maxPoints，
 * 并且一定包含第 1 次与最后一次。
 */
export function downsampleSeries(means: readonly number[], maxPoints = 260): SeriesPoint[] {
  const total = means.length;
  if (total === 0) {
    return [];
  }
  const picked = new Set<number>();
  const head = Math.min(total, 60);
  for (let i = 1; i <= head; i += 1) {
    picked.add(i);
  }
  if (total > head) {
    const slots = Math.max(10, maxPoints - head);
    const ratio = (total / head) ** (1 / slots);
    let position = head;
    for (let k = 0; k < slots; k += 1) {
      position *= ratio;
      picked.add(Math.min(total, Math.max(head + 1, Math.round(position))));
    }
    picked.add(total);
  }
  return [...picked].sort((a, b) => a - b).map((n) => ({ n, avg: means[n - 1] }));
}

/* ------------------------------------------------------------------ */
/* 一组数据的平均值、方差、标准差（总体定义，分母为 N）                      */
/* ------------------------------------------------------------------ */

export function mean(values: readonly number[]): number {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length === 0) {
    return 0;
  }
  return clean.reduce((sum, v) => sum + v, 0) / clean.length;
}

export function deviations(values: readonly number[], mu = mean(values)): number[] {
  return values.map((v) => safe(v) - mu);
}

export function squaredDeviations(values: readonly number[], mu = mean(values)): number[] {
  return deviations(values, mu).map((d) => d * d);
}

/** 总体方差 Var = (1/N)·Σ(xᵢ−μ)² */
export function populationVariance(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const mu = mean(values);
  return squaredDeviations(values, mu).reduce((sum, d) => sum + d, 0) / values.length;
}

/** 总体标准差 σ = √Var */
export function populationStd(values: readonly number[]): number {
  return Math.sqrt(populationVariance(values));
}

export interface Summary {
  count: number;
  mean: number;
  variance: number;
  std: number;
  min: number;
  max: number;
}

export function summarize(values: readonly number[]): Summary {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length === 0) {
    return { count: 0, mean: 0, variance: 0, std: 0, min: 0, max: 0 };
  }
  const variance = populationVariance(clean);
  return {
    count: clean.length,
    mean: mean(clean),
    variance,
    std: Math.sqrt(variance),
    min: Math.min(...clean),
    max: Math.max(...clean),
  };
}

/** 落在 [mu−k·sigma, mu+k·sigma] 内的比例（σ=0 时，只有恰好等于 μ 的数据才算在内） */
export function shareWithin(values: readonly number[], mu: number, sigma: number, k: number): number {
  if (values.length === 0) {
    return 0;
  }
  const half = Math.abs(k * sigma) + 1e-9;
  const inside = values.filter((v) => Math.abs(v - mu) <= half).length;
  return inside / values.length;
}

/** 正态分布下 μ±kσ 内的理论比例（k=1,2,3 的经验规则） */
export const NORMAL_RULE: { k: 1 | 2 | 3; share: number }[] = [
  { k: 1, share: 0.682689 },
  { k: 2, share: 0.9545 },
  { k: 3, share: 0.9973 },
];

/* ------------------------------------------------------------------ */
/* 连续型：均匀分布、正态分布、直方图                                      */
/* ------------------------------------------------------------------ */

/** 均匀分布 U(a,b) 的合法参数：b−a 至少 minWidth */
export function sanitizeInterval(a: number, b: number, minWidth = 0.2): { a: number; b: number } {
  const lo = safe(a, 0);
  const hi = safe(b, lo + minWidth);
  return hi - lo >= minWidth ? { a: lo, b: hi } : { a: lo, b: lo + minWidth };
}

export function uniformMean(a: number, b: number): number {
  return (a + b) / 2;
}

export function uniformVariance(a: number, b: number): number {
  return ((b - a) * (b - a)) / 12;
}

export function uniformPdf(a: number, b: number, x: number): number {
  return b > a && x >= a && x <= b ? 1 / (b - a) : 0;
}

/** 生成 count 个 U(a,b) 样本。同一个 seed 的前 k 个样本永远相同，因此“增加样本”不会改变已有数据。 */
export function uniformSamples(a: number, b: number, count: number, seed: number): number[] {
  const rng = createRng(seed);
  const n = Math.max(0, Math.floor(safe(count)));
  return Array.from({ length: n }, () => a + (b - a) * rng());
}

/** 标准正态随机数（Box–Muller），每个样本固定消耗两个均匀随机数，因此前缀稳定 */
export function standardNormals(count: number, seed: number): number[] {
  const rng = createRng(seed);
  const n = Math.max(0, Math.floor(safe(count)));
  return Array.from({ length: n }, () => {
    const u1 = Math.max(rng(), 1e-12);
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  });
}

export function normalPdf(x: number, mu: number, sigma: number): number {
  const s = Math.max(1e-9, safe(sigma, 1));
  const z = (x - mu) / s;
  return safe(Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI)));
}

export interface Bin {
  lo: number;
  hi: number;
  center: number;
  count: number;
  /** 频率密度 = 频数 / (样本数 × 组距)，所有柱子面积之和为 1 */
  density: number;
}

/** 等宽直方图：区间 [lo, hi]，最后一组包含右端点，区间之外的数据忽略 */
export function histogram(values: readonly number[], lo: number, hi: number, bins: number): Bin[] {
  const binCount = Math.max(1, Math.round(safe(bins, 1)));
  const width = (hi - lo) / binCount;
  const result: Bin[] = Array.from({ length: binCount }, (_, i) => ({
    lo: lo + i * width,
    hi: lo + (i + 1) * width,
    center: lo + (i + 0.5) * width,
    count: 0,
    density: 0,
  }));
  if (!(width > 0)) {
    return result;
  }
  let inside = 0;
  for (const v of values) {
    if (!Number.isFinite(v) || v < lo || v > hi) {
      continue;
    }
    result[Math.min(binCount - 1, Math.floor((v - lo) / width))].count += 1;
    inside += 1;
  }
  if (inside > 0) {
    for (const bin of result) {
      bin.density = bin.count / (inside * width);
    }
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* 从“离散加权平均”过渡到“积分”：把区间切成 k 个小段                         */
/* ------------------------------------------------------------------ */

export interface Slice {
  lo: number;
  hi: number;
  /** 代表值 x */
  x: number;
  /** 小段内的概率 ≈ f(x)·Δx */
  probability: number;
  /** 对期望的贡献 x·f(x)·Δx */
  contribution: number;
}

/**
 * 把区间 [a,b] 切成 k 个等宽小段，用左端点（或中点）作代表值，返回每段的概率与贡献。
 * 所有贡献之和就是离散加权平均 Σ x·f(x)·Δx，k 越大越接近积分 ∫x·f(x)dx。
 */
export function sliceExpectation(
  density: (x: number) => number,
  a: number,
  b: number,
  k: number,
  anchor: "left" | "mid" = "left",
): { slices: Slice[]; sum: number } {
  const count = Math.max(1, Math.min(2000, Math.round(safe(k, 1))));
  const width = (b - a) / count;
  const slices: Slice[] = [];
  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    const lo = a + i * width;
    const hi = lo + width;
    const x = anchor === "left" ? lo : (lo + hi) / 2;
    const probability = safe(density(x)) * width;
    const contribution = x * probability;
    slices.push({ lo, hi, x, probability, contribution });
    sum += contribution;
  }
  return { slices, sum };
}

/* ------------------------------------------------------------------ */
/* 生产线数据（第 44 课）                                                 */
/* ------------------------------------------------------------------ */

export const MIN_PRODUCTS = 3;
export const MAX_PRODUCTS = 10;
export const MIN_LENGTH = 50;
export const MAX_LENGTH = 150;

export function sanitizeLength(value: number, fallback = 100): number {
  return clamp(roundTo(safe(value, fallback), 3), MIN_LENGTH, MAX_LENGTH);
}

/** 调整产品数量：多了就截断，少了就用补位值（默认是目标长度）补齐 */
export function resizeData(values: readonly number[], count: number, fill: number): number[] {
  const n = clamp(Math.round(safe(count, values.length)), MIN_PRODUCTS, MAX_PRODUCTS);
  return Array.from({ length: n }, (_, i) => (i < values.length ? values[i] : fill));
}

/**
 * 增加随机误差：把每个数据到平均值的距离放大 1.3 倍，再加上一个 ±0.5 内的随机扰动（修约到 0.1）。
 * 只能在事件处理函数里使用（需要传入 Math.random 或种子随机数）。
 */
export function addRandomError(values: readonly number[], rng: Rng): number[] {
  const mu = mean(values);
  return values.map((v) => sanitizeLength(roundTo(mu + (v - mu) * 1.3 + (rng() - 0.5), 1)));
}

/** 减少随机误差：把每个数据向平均值靠拢 30%（修约到 0.1） */
export function reduceRandomError(values: readonly number[]): number[] {
  const mu = mean(values);
  return values.map((v) => sanitizeLength(roundTo(mu + (v - mu) * 0.7, 1)));
}

/** 把数据按 width 分组（每组以 width 的整数倍为中心，例如 width=1 时 100 mm 一组的范围是 99.5~100.5），返回每组中心与个数 */
export function groupCounts(
  series: readonly (readonly number[])[],
  width: number,
): { center: number; counts: number[] }[] {
  const all = series.flat().filter((v) => Number.isFinite(v));
  if (all.length === 0) {
    return [];
  }
  const w = Math.max(0.1, safe(width, 1));
  const first = Math.floor(Math.min(...all) / w + 0.5 + 1e-9);
  const last = Math.floor(Math.max(...all) / w + 0.5 + 1e-9);
  const rows: { center: number; counts: number[] }[] = [];
  for (let k = first; k <= last; k += 1) {
    rows.push({ center: roundTo(k * w, 4), counts: series.map(() => 0) });
  }
  series.forEach((values, s) => {
    for (const v of values) {
      if (Number.isFinite(v)) {
        const k = Math.floor(v / w + 0.5 + 1e-9);
        rows[k - first].counts[s] += 1;
      }
    }
  });
  return rows;
}
