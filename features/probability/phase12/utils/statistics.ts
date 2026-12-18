/**
 * 第 61—65 课共用的统计与随机模拟工具。
 * 纯函数；渲染期用 createRng(seed)，事件里用 randomSeed() / Math.random。
 */
export type Rng = () => number;

export function safe(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, digits = 6): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  const rounded = Math.round((value + Number.EPSILON * Math.sign(value)) * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

export function fmt(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "—";
  const rounded = roundTo(value, digits);
  return (rounded === 0 ? 0 : rounded).toFixed(digits);
}

export function fmtPct(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return `${fmt(value * 100, digits)}%`;
}

/** mulberry32 确定性 RNG */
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

export function randomSeed(): number {
  return Math.floor(Math.random() * 4294967295);
}

export function mean(values: readonly number[]): number {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length === 0) return 0;
  return clean.reduce((s, v) => s + v, 0) / clean.length;
}

/** 总体方差（分母 N） */
export function populationVariance(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const mu = mean(values);
  return values.reduce((s, v) => s + (safe(v) - mu) ** 2, 0) / values.length;
}

/** 样本方差（分母 n−1）；n<2 时返回 0 */
export function sampleVariance(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const mu = mean(values);
  return values.reduce((s, v) => s + (safe(v) - mu) ** 2, 0) / (values.length - 1);
}

export function populationStd(values: readonly number[]): number {
  return Math.sqrt(populationVariance(values));
}

export function sampleStd(values: readonly number[]): number {
  return Math.sqrt(sampleVariance(values));
}

/** 标准误 SE = σ / √n（σ 为总体标准差） */
export function standardError(sigma: number, n: number): number {
  const nn = Math.max(1, Math.floor(safe(n, 1)));
  return Math.max(0, safe(sigma)) / Math.sqrt(nn);
}

export interface HistBin {
  lo: number;
  hi: number;
  center: number;
  count: number;
  density: number;
  label: string;
}

export function histogram(values: readonly number[], lo: number, hi: number, bins: number): HistBin[] {
  const binCount = Math.max(1, Math.round(safe(bins, 1)));
  const width = (hi - lo) / binCount;
  const result: HistBin[] = Array.from({ length: binCount }, (_, i) => ({
    lo: lo + i * width,
    hi: lo + (i + 1) * width,
    center: lo + (i + 0.5) * width,
    count: 0,
    density: 0,
    label: fmt(lo + (i + 0.5) * width, 2),
  }));
  if (!(width > 0)) return result;
  let inside = 0;
  for (const v of values) {
    if (!Number.isFinite(v) || v < lo || v > hi) continue;
    const idx = Math.min(binCount - 1, Math.floor((v - lo) / width));
    result[idx].count += 1;
    inside += 1;
  }
  if (inside > 0) {
    for (const bin of result) {
      bin.density = bin.count / (inside * width);
    }
  }
  return result;
}

/** Box–Muller 标准正态 */
export function sampleStandardNormal(rng: Rng): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function sampleNormal(mu: number, sigma: number, rng: Rng): number {
  return safe(mu) + Math.max(1e-12, safe(sigma, 1)) * sampleStandardNormal(rng);
}

export function sampleUniform(a: number, b: number, rng: Rng): number {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return lo + (hi - lo) * rng();
}

/** 公平硬币：1=正面，0=反面 */
export function tossCoin(p: number, rng: Rng): 0 | 1 {
  return rng() < clamp(p, 0, 1) ? 1 : 0;
}

export function tossCoins(n: number, p: number, rng: Rng): number[] {
  const count = clamp(Math.floor(safe(n)), 0, 100000);
  return Array.from({ length: count }, () => tossCoin(p, rng));
}

export interface RunningFreqPoint {
  n: number;
  freq: number;
  heads: number;
}

/** 累计正面频率序列；可选抽稀 */
export function runningFrequency(tosses: readonly number[], maxPoints = 300): RunningFreqPoint[] {
  if (tosses.length === 0) return [];
  const total = tosses.length;
  const picked = new Set<number>();
  const head = Math.min(total, 80);
  for (let i = 1; i <= head; i += 1) picked.add(i);
  if (total > head) {
    const slots = Math.max(20, maxPoints - head);
    const ratio = (total / head) ** (1 / slots);
    let pos = head;
    for (let k = 0; k < slots; k += 1) {
      pos *= ratio;
      picked.add(Math.min(total, Math.max(head + 1, Math.round(pos))));
    }
    picked.add(total);
  }
  let heads = 0;
  const all: RunningFreqPoint[] = [];
  for (let i = 0; i < total; i += 1) {
    heads += tosses[i] ? 1 : 0;
    all.push({ n: i + 1, freq: heads / (i + 1), heads });
  }
  return [...picked].sort((a, b) => a - b).map((n) => all[n - 1]);
}

/** 切比雪夫上界：P(|X−μ|≥a) ≤ σ²/a²，夹到 [0,1] */
export function chebyshevBound(sigma: number, a: number): number {
  const aa = Math.abs(safe(a));
  if (aa < 1e-12) return 1;
  return clamp((safe(sigma) ** 2) / (aa * aa), 0, 1);
}

/** k 形式：P(|X−μ|≥kσ) ≤ 1/k² */
export function chebyshevBoundK(k: number): number {
  const kk = Math.abs(safe(k));
  if (kk < 1e-12) return 1;
  return clamp(1 / (kk * kk), 0, 1);
}

export type DistKind = "normal" | "uniform" | "twoPoint";

/** 按分布生成长度为 n 的样本，期望 μ、标准差 σ（两点分布取 ±a 使方差=σ²） */
export function sampleFromDist(kind: DistKind, n: number, mu: number, sigma: number, rng: Rng): number[] {
  const count = clamp(Math.floor(safe(n)), 0, 50000);
  const s = Math.max(1e-9, safe(sigma, 1));
  const m = safe(mu);
  if (kind === "normal") {
    return Array.from({ length: count }, () => sampleNormal(m, s, rng));
  }
  if (kind === "uniform") {
    // U(μ − √3 σ, μ + √3 σ) 方差 = σ²
    const half = s * Math.sqrt(3);
    return Array.from({ length: count }, () => sampleUniform(m - half, m + half, rng));
  }
  // 两点：P(X=μ−σ)=P(X=μ+σ)=1/2，方差=σ²
  return Array.from({ length: count }, () => (rng() < 0.5 ? m - s : m + s));
}

/** Monte Carlo：估计 P(|X̄ₙ − p| ≥ ε)，每次试验 n 次抛币 */
export function estimateDeviationProb(
  n: number,
  epsilon: number,
  p: number,
  trials: number,
  rng: Rng,
): { prob: number; exceed: number; lastMean: number; lastError: number } {
  const nn = clamp(Math.floor(safe(n)), 1, 10000);
  const eps = Math.max(1e-9, safe(epsilon));
  const pp = clamp(p, 0, 1);
  const T = clamp(Math.floor(safe(trials)), 1, 5000);
  let exceed = 0;
  let lastMean = 0;
  for (let t = 0; t < T; t += 1) {
    let sum = 0;
    for (let i = 0; i < nn; i += 1) sum += tossCoin(pp, rng);
    const m = sum / nn;
    lastMean = m;
    if (Math.abs(m - pp) >= eps) exceed += 1;
  }
  return {
    prob: exceed / T,
    exceed,
    lastMean,
    lastError: Math.abs(lastMean - pp),
  };
}

/** 对多个 n 估计偏差概率，供折线图 */
export function deviationCurve(
  nList: readonly number[],
  epsilon: number,
  p: number,
  trials: number,
  seed: number,
): { n: number; prob: number }[] {
  const rng = createRng(seed);
  return nList.map((n) => {
    const r = estimateDeviationProb(n, epsilon, p, trials, rng);
    return { n, prob: r.prob };
  });
}

/** IID 产品长度；非同分布时均值随序号线性漂移 */
export function generateProductLengths(
  n: number,
  mu: number,
  sigma: number,
  mode: "iid" | "drift",
  seed: number,
  driftTotal = 4,
): number[] {
  const rng = createRng(seed);
  const count = clamp(Math.floor(safe(n)), 0, 5000);
  const s = Math.max(1e-9, safe(sigma, 1));
  return Array.from({ length: count }, (_, i) => {
    const meanI = mode === "iid" ? mu : mu + (driftTotal * i) / Math.max(1, count - 1);
    return sampleNormal(meanI, s, rng);
  });
}

export function batchStats(values: readonly number[], batchSize: number): { batch: number; mean: number; std: number; count: number }[] {
  const size = Math.max(1, Math.floor(safe(batchSize, 1)));
  const result: { batch: number; mean: number; std: number; count: number }[] = [];
  for (let i = 0, b = 1; i < values.length; i += size, b += 1) {
    const slice = values.slice(i, i + size);
    result.push({ batch: b, mean: mean(slice), std: populationStd(slice), count: slice.length });
  }
  return result;
}

/** 重复抽样得到样本均值列表 */
export function repeatedSampleMeans(
  sampleSize: number,
  repeats: number,
  mu: number,
  sigma: number,
  seed: number,
): number[] {
  const rng = createRng(seed);
  const n = clamp(Math.floor(safe(sampleSize)), 1, 5000);
  const R = clamp(Math.floor(safe(repeats)), 1, 2000);
  const out: number[] = [];
  for (let r = 0; r < R; r += 1) {
    let sum = 0;
    for (let i = 0; i < n; i += 1) sum += sampleNormal(mu, sigma, rng);
    out.push(sum / n);
  }
  return out;
}
