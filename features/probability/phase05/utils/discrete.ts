/**
 * 第 26—30 课共用：四种离散分布（二项、几何、超几何、泊松）的精确概率计算与随机模拟。
 *
 * 数值稳定性：
 * - 阶乘、组合数全部在对数域计算（lnFactorial / logChoose），再取指数，
 *   所以 C(1000,500)、λ=100 的泊松、n=100 的二项分布都不会溢出或下溢成 NaN。
 * - 需要展示精确整数时使用 BigInt（chooseBig）。
 * - “至少 k 件”这类上尾概率直接把小概率从后往前累加，不用 1 − F(k−1) 相减，避免抵消误差。
 *
 * 随机数发生器 rng 由调用方传入（默认 Math.random），只能在事件处理函数中调用。
 */
import { PROB_EPSILON, clamp, type Rng } from "../../phase04/utils/random";

export type { Rng };

/* ------------------------------------------------------------------ */
/* 基础：阶乘、组合数                                                   */
/* ------------------------------------------------------------------ */

const lnFactTable: number[] = [0, 0];

/** ln(n!)。n 会被取整；负数或非有限数返回 NaN */
export function lnFactorial(n: number): number {
  if (!Number.isFinite(n) || n < 0) {
    return Number.NaN;
  }
  const m = Math.floor(n);
  while (lnFactTable.length <= m) {
    const i = lnFactTable.length;
    lnFactTable.push(lnFactTable[i - 1] + Math.log(i));
  }
  return lnFactTable[m];
}

/** ln C(n,k)。k 越界（k<0 或 k>n）时返回 -Infinity，表示组合数为 0 */
export function logChoose(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) {
    return Number.NEGATIVE_INFINITY;
  }
  return lnFactorial(n) - lnFactorial(k) - lnFactorial(n - k);
}

/** 近似的组合数（double），大组合数可能超过 2^53，只用于概率计算，不用于精确显示 */
export function choose(n: number, k: number): number {
  const lc = logChoose(n, k);
  return lc === Number.NEGATIVE_INFINITY ? 0 : Math.exp(lc);
}

/** 精确组合数（BigInt）。k 越界返回 0 */
export function chooseBig(n: number, k: number): bigint {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) {
    return BigInt(0);
  }
  const m = Math.min(k, n - k);
  let result = BigInt(1);
  for (let i = 1; i <= m; i += 1) {
    // 每一步结果都是整数，所以整除是精确的
    result = (result * BigInt(n - m + i)) / BigInt(i);
  }
  return result;
}

/** 把很大的整数显示成易读形式：小于 10^12 用千分位，否则用科学计数法（如 1.01×10^29） */
export function formatBig(value: bigint): string {
  const text = value.toString();
  if (text.length <= 12) {
    return text.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  const mantissa = `${text[0]}.${text.slice(1, 3)}`;
  return `${mantissa}×10^${text.length - 1}`;
}

/** 连乘展开式 n!/(k!(n-k)!) 的文字说明所用：小数字时返回精确整数文字，否则科学计数法 */
export function formatChoose(n: number, k: number): string {
  return formatBig(chooseBig(n, k));
}

/* ------------------------------------------------------------------ */
/* 显示与安全                                                           */
/* ------------------------------------------------------------------ */

/** 概率显示：0 显示 "0"；非常小的概率用科学计数法；不会出现 NaN / Infinity */
export function fmtProb(value: number, digits = 4): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  if (value === 0) {
    return "0";
  }
  if (Math.abs(value) < 10 ** -digits) {
    return value.toExponential(2).replace("e-", "×10^-").replace("e+", "×10^");
  }
  return value.toFixed(digits);
}

/** 把整数转成 KaTeX 源码：位数少时加千分位，位数多时用科学计数法 */
export function texBig(value: bigint): string {
  const text = value.toString();
  if (text.length <= 15) {
    return text.replace(/\B(?=(\d{3})+(?!\d))/g, "{,}");
  }
  return `${text[0]}.${text.slice(1, 3)}\\times10^{${text.length - 1}}`;
}

/** 把概率转成 KaTeX 源码（很小的概率用科学计数法） */
export function texProb(value: number, digits = 6): string {
  if (!Number.isFinite(value)) {
    return "\\text{—}";
  }
  if (value === 0) {
    return "0";
  }
  if (Math.abs(value) < 10 ** -4) {
    const [mantissa, exponent] = value.toExponential(2).split("e");
    return `${mantissa}\\times10^{${Number.parseInt(exponent, 10)}}`;
  }
  return value.toFixed(digits);
}

/** 概率的百分数显示 */
export function fmtProbPercent(value: number, digits = 2): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  if (value === 0) {
    return "0%";
  }
  if (Math.abs(value) * 100 < 10 ** -digits) {
    return `<${(10 ** -digits).toFixed(digits)}%`;
  }
  return `${(value * 100).toFixed(digits)}%`;
}

/** 一般数值显示（期望、方差等）；非有限数显示 "—" */
export function fmtNum(value: number, digits = 4): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  let text = (Object.is(value, -0) ? 0 : value).toFixed(digits);
  if (text.includes(".")) {
    // 去掉多余的尾零，但至少保留 2 位小数（与课程中的写法一致）
    text = text.replace(/0+$/, "");
    const decimals = text.split(".")[1].length;
    if (decimals < 2) {
      text += "0".repeat(2 - decimals);
    }
  }
  return text === "-0.00" ? "0.00" : text;
}

function toInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return clamp(Math.round(value), min, max);
}

/* ------------------------------------------------------------------ */
/* 通用：由分布列求累计概率、上尾概率、众数                              */
/* ------------------------------------------------------------------ */

/** Σ pmf[0..k]（k 越界时自动截断：k<0 得 0，k≥长度得全部之和） */
export function cdfOfArray(pmf: readonly number[], k: number): number {
  if (!Number.isFinite(k) || k < 0) {
    return 0;
  }
  const end = Math.min(pmf.length - 1, Math.floor(k));
  let total = 0;
  for (let i = 0; i <= end; i += 1) {
    total += pmf[i];
  }
  return Math.min(1, total);
}

/** Σ pmf[k..]：从最小的尾部往前累加，保持精度 */
export function tailOfArray(pmf: readonly number[], k: number): number {
  if (!Number.isFinite(k)) {
    return Number.NaN;
  }
  const start = Math.max(0, Math.ceil(k));
  let total = 0;
  for (let i = pmf.length - 1; i >= start; i -= 1) {
    total += pmf[i];
  }
  return Math.min(1, total);
}

/** 概率最大的取值下标（并列时全部返回，容差为相对 1e-9） */
export function modesOfArray(pmf: readonly number[]): number[] {
  let best = 0;
  for (const p of pmf) {
    if (p > best) {
      best = p;
    }
  }
  if (best <= 0) {
    return [];
  }
  const modes: number[] = [];
  pmf.forEach((p, i) => {
    if (Math.abs(p - best) <= best * 1e-9) {
      modes.push(i);
    }
  });
  return modes;
}

/** 分布列总和校验：返回总和、与 1 的差、是否在容差内 */
export function pmfTotal(pmf: readonly number[]): { total: number; gap: number; ok: boolean } {
  let total = 0;
  for (let i = pmf.length - 1; i >= 0; i -= 1) {
    total += pmf[i];
  }
  const gap = total - 1;
  return { total, gap, ok: Number.isFinite(total) && Math.abs(gap) < PROB_EPSILON };
}

/** 找到“有明显概率”的取值区间 [lo, hi]，用来决定图表横轴范围（两端各多留 1 个取值） */
export function visibleRange(pmf: readonly number[], eps = 1e-4): [number, number] {
  let lo = pmf.length - 1;
  let hi = 0;
  pmf.forEach((p, i) => {
    if (p >= eps) {
      lo = Math.min(lo, i);
      hi = Math.max(hi, i);
    }
  });
  if (lo > hi) {
    return [0, Math.max(0, Math.min(pmf.length - 1, 5))];
  }
  return [Math.max(0, lo - 1), Math.min(pmf.length - 1, hi + 1)];
}

/* ------------------------------------------------------------------ */
/* 二项分布 B(n, p)                                                     */
/* ------------------------------------------------------------------ */

export function sanitizeBinomial(n: number, p: number): { n: number; p: number } {
  return { n: toInt(n, 0, 100000), p: clamp(p, 0, 1) };
}

/** P(X=k)=C(n,k) p^k (1-p)^(n-k)，对数域计算；k 不在 0..n 内时为 0 */
export function binomialPmf(n: number, p: number, k: number): number {
  const params = sanitizeBinomial(n, p);
  if (!Number.isInteger(k) || k < 0 || k > params.n) {
    return 0;
  }
  if (params.p === 0) {
    return k === 0 ? 1 : 0;
  }
  if (params.p === 1) {
    return k === params.n ? 1 : 0;
  }
  const logP =
    logChoose(params.n, k) + k * Math.log(params.p) + (params.n - k) * Math.log1p(-params.p);
  return Math.exp(logP);
}

/** 返回长度 n+1 的数组：下标 k 对应 P(X=k) */
export function binomialPmfArray(n: number, p: number): number[] {
  const params = sanitizeBinomial(n, p);
  return Array.from({ length: params.n + 1 }, (_, k) => binomialPmf(params.n, params.p, k));
}

export function binomialMean(n: number, p: number): number {
  const params = sanitizeBinomial(n, p);
  return params.n * params.p;
}

export function binomialVariance(n: number, p: number): number {
  const params = sanitizeBinomial(n, p);
  return params.n * params.p * (1 - params.p);
}

export function binomialSd(n: number, p: number): number {
  return Math.sqrt(binomialVariance(n, p));
}

/* ------------------------------------------------------------------ */
/* 几何分布 G(p)：首次成功所需的试验次数 k = 1, 2, 3, …                  */
/* ------------------------------------------------------------------ */

/** P(X=k)=(1-p)^(k-1) p；k 必须是 ≥1 的整数 */
export function geometricPmf(p: number, k: number): number {
  const q = clamp(p, 0, 1);
  if (!Number.isInteger(k) || k < 1 || q === 0) {
    return 0;
  }
  if (q === 1) {
    return k === 1 ? 1 : 0;
  }
  return Math.exp((k - 1) * Math.log1p(-q)) * q;
}

/** P(X>k)=(1-p)^k：前 k 次都失败 */
export function geometricSurvival(p: number, k: number): number {
  const q = clamp(p, 0, 1);
  if (!Number.isFinite(k) || k <= 0) {
    return 1;
  }
  if (q === 0) {
    return 1;
  }
  if (q === 1) {
    return 0;
  }
  return Math.exp(Math.floor(k) * Math.log1p(-q));
}

/** P(X≤k)=1-(1-p)^k */
export function geometricCdf(p: number, k: number): number {
  const q = clamp(p, 0, 1);
  if (!Number.isFinite(k) || k < 1) {
    return 0;
  }
  if (q === 0) {
    return 0;
  }
  if (q === 1) {
    return 1;
  }
  return -Math.expm1(Math.floor(k) * Math.log1p(-q));
}

/** E(X)=1/p；p=0 时不存在（返回 NaN，界面显示“—”） */
export function geometricMean(p: number): number {
  const q = clamp(p, 0, 1);
  return q === 0 ? Number.NaN : 1 / q;
}

/** D(X)=(1-p)/p² */
export function geometricVariance(p: number): number {
  const q = clamp(p, 0, 1);
  return q === 0 ? Number.NaN : (1 - q) / (q * q);
}

/** 几何分布的前 maxK 项分布列：下标 i 对应 k=i+1 */
export function geometricPmfArray(p: number, maxK: number): number[] {
  const count = toInt(maxK, 1, 10000);
  return Array.from({ length: count }, (_, i) => geometricPmf(p, i + 1));
}

/* ------------------------------------------------------------------ */
/* 超几何分布 H(N, K, n)                                                */
/* ------------------------------------------------------------------ */

export interface HyperParams {
  /** 总体数量 */
  N: number;
  /** 总体中“目标”（如不合格品）数量 */
  K: number;
  /** 抽样数量 */
  n: number;
}

/** 把参数限制到合法范围：N≥1，0≤K≤N，0≤n≤N */
export function sanitizeHyper(params: HyperParams): HyperParams {
  const N = toInt(params.N, 1, 100000);
  const K = toInt(params.K, 0, N);
  const n = toInt(params.n, 0, N);
  return { N, K, n };
}

/** k 的合法取值范围：max(0, n-(N-K)) ≤ k ≤ min(n, K) */
export function hyperSupport(params: HyperParams): [number, number] {
  const { N, K, n } = sanitizeHyper(params);
  return [Math.max(0, n - (N - K)), Math.min(n, K)];
}

/** P(X=k)=C(K,k)C(N-K,n-k)/C(N,n)，对数域计算 */
export function hypergeomPmf(params: HyperParams, k: number): number {
  const { N, K, n } = sanitizeHyper(params);
  const [lo, hi] = hyperSupport({ N, K, n });
  if (!Number.isInteger(k) || k < lo || k > hi) {
    return 0;
  }
  const logP = logChoose(K, k) + logChoose(N - K, n - k) - logChoose(N, n);
  return Math.exp(logP);
}

/** 长度 n+1 的数组：下标 k 对应 P(X=k)（超出支撑集的取值概率为 0） */
export function hypergeomPmfArray(params: HyperParams): number[] {
  const clean = sanitizeHyper(params);
  return Array.from({ length: clean.n + 1 }, (_, k) => hypergeomPmf(clean, k));
}

export function hypergeomMean(params: HyperParams): number {
  const { N, K, n } = sanitizeHyper(params);
  return (n * K) / N;
}

/** D(X)=n (K/N)(1-K/N)(N-n)/(N-1)；N=1 时为 0 */
export function hypergeomVariance(params: HyperParams): number {
  const { N, K, n } = sanitizeHyper(params);
  if (N <= 1) {
    return 0;
  }
  const ratio = K / N;
  return n * ratio * (1 - ratio) * ((N - n) / (N - 1));
}

/** 有放回抽样：每次抽到目标的概率 K/N 保持不变，所以服从 B(n, K/N) */
export function withReplacementPmfArray(params: HyperParams): number[] {
  const { N, K, n } = sanitizeHyper(params);
  return binomialPmfArray(n, K / N);
}

/* ------------------------------------------------------------------ */
/* 泊松分布 Poisson(λ)                                                  */
/* ------------------------------------------------------------------ */

export const MAX_LAMBDA = 500;

export function sanitizeLambda(lambda: number): number {
  if (!Number.isFinite(lambda)) {
    return 0;
  }
  return clamp(lambda, 0, MAX_LAMBDA);
}

/** P(X=k)=e^{-λ} λ^k / k!，对数域计算；λ=0 时只有 k=0 的概率为 1 */
export function poissonPmf(lambda: number, k: number): number {
  const lam = sanitizeLambda(lambda);
  if (!Number.isInteger(k) || k < 0) {
    return 0;
  }
  if (lam === 0) {
    return k === 0 ? 1 : 0;
  }
  return Math.exp(-lam + k * Math.log(lam) - lnFactorial(k));
}

/** 取值上限：超过 λ + 12√λ + 20 的概率小于 1e-14，截断后总和仍可校验为 1 */
export function poissonCutoff(lambda: number): number {
  const lam = sanitizeLambda(lambda);
  return Math.ceil(lam + 12 * Math.sqrt(lam) + 20);
}

/** 返回下标 0..poissonCutoff 的分布列 */
export function poissonPmfArray(lambda: number, maxK?: number): number[] {
  const lam = sanitizeLambda(lambda);
  const top = maxK === undefined ? poissonCutoff(lam) : toInt(maxK, 0, 5000);
  return Array.from({ length: top + 1 }, (_, k) => poissonPmf(lam, k));
}

export function poissonMean(lambda: number): number {
  return sanitizeLambda(lambda);
}

export function poissonVariance(lambda: number): number {
  return sanitizeLambda(lambda);
}

/** 把“每小时 λ”换算成“长度为 minutes 分钟的区间”内的平均次数 */
export function scaleLambda(lambdaPerHour: number, minutes: number): number {
  if (!Number.isFinite(lambdaPerHour) || !Number.isFinite(minutes)) {
    return 0;
  }
  return Math.max(0, lambdaPerHour) * (Math.max(0, minutes) / 60);
}

/* ------------------------------------------------------------------ */
/* 随机模拟                                                             */
/* ------------------------------------------------------------------ */

/** 二项分布抽样：做 n 次独立试验，数成功次数 */
export function sampleBinomial(n: number, p: number, rng: Rng = Math.random): number {
  const params = sanitizeBinomial(n, p);
  let count = 0;
  for (let i = 0; i < params.n; i += 1) {
    if (rng() < params.p) {
      count += 1;
    }
  }
  return count;
}

/** 几何分布抽样：逐次检测直到成功，返回检测次数。p=0 时永远不会成功，返回 maxTrials */
export function sampleGeometric(p: number, rng: Rng = Math.random, maxTrials = 100000): number {
  const q = clamp(p, 0, 1);
  if (q === 0) {
    return maxTrials;
  }
  let trials = 1;
  while (trials < maxTrials && rng() >= q) {
    trials += 1;
  }
  return trials;
}

/** 超几何抽样（不放回）：依次抽取 n 个，第 i 次抽到目标的概率 = 剩余目标数/剩余总数 */
export function sampleHypergeom(params: HyperParams, rng: Rng = Math.random): number {
  const { N, K, n } = sanitizeHyper(params);
  let remainTotal = N;
  let remainTarget = K;
  let hit = 0;
  for (let i = 0; i < n; i += 1) {
    if (rng() * remainTotal < remainTarget) {
      hit += 1;
      remainTarget -= 1;
    }
    remainTotal -= 1;
  }
  return hit;
}

/** 有放回抽样：每次抽到目标的概率都是 K/N */
export function sampleWithReplacement(params: HyperParams, rng: Rng = Math.random): number {
  const { N, K, n } = sanitizeHyper(params);
  return sampleBinomial(n, K / N, rng);
}

/**
 * 不放回地抽取 n 个位置（0..N-1）。返回按抽取顺序排列的下标，
 * 用 Fisher–Yates 局部洗牌，每个子集等可能。
 */
export function drawWithoutReplacement(N: number, n: number, rng: Rng = Math.random): number[] {
  const total = toInt(N, 0, 100000);
  const count = toInt(n, 0, total);
  const pool = Array.from({ length: total }, (_, i) => i);
  const drawn: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const j = i + Math.floor(rng() * (total - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    drawn.push(pool[i]);
  }
  return drawn;
}

/** 泊松分布抽样（Knuth 算法）；λ 较大时拆成若干份相加，避免 e^{-λ} 下溢 */
export function samplePoisson(lambda: number, rng: Rng = Math.random): number {
  const lam = sanitizeLambda(lambda);
  if (lam === 0) {
    return 0;
  }
  const chunks = Math.max(1, Math.ceil(lam / 20));
  const part = lam / chunks;
  const limit = Math.exp(-part);
  let total = 0;
  for (let c = 0; c < chunks; c += 1) {
    let k = 0;
    let product = rng();
    while (product > limit) {
      k += 1;
      product *= rng();
    }
    total += k;
  }
  return total;
}

/**
 * 模拟一个泊松过程：相邻请求之间的间隔服从指数分布（平均 1/rate 小时），
 * 返回 [0, hours) 内所有事件发生的时刻（单位：小时，升序）。
 * 事件数最多 maxEvents 个（防止参数过大卡死页面）。
 */
export function simulatePoissonProcess(
  ratePerHour: number,
  hours: number,
  rng: Rng = Math.random,
  maxEvents = 20000,
): number[] {
  const rate = Number.isFinite(ratePerHour) ? Math.max(0, ratePerHour) : 0;
  const span = Number.isFinite(hours) ? Math.max(0, hours) : 0;
  const times: number[] = [];
  if (rate === 0 || span === 0) {
    return times;
  }
  let t = 0;
  while (times.length < maxEvents) {
    t += -Math.log(1 - rng()) / rate;
    if (t >= span) {
      break;
    }
    times.push(t);
  }
  return times;
}

/** 统计事件时刻落在每个长度为 width 的区间里的个数；只统计完整的区间 [0, intervals·width) */
export function countPerInterval(times: readonly number[], width: number, intervals: number): number[] {
  const m = toInt(intervals, 0, 100000);
  const counts = Array.from({ length: m }, () => 0);
  if (!(width > 0)) {
    return counts;
  }
  for (const t of times) {
    const index = Math.floor(t / width);
    if (index >= 0 && index < m) {
      counts[index] += 1;
    }
  }
  return counts;
}

/** 把一组整数样本统计成频数数组：下标 k 的值 = 样本中等于 k 的个数（超过 maxValue 的并入最后一格之外，不计入） */
export function tally(samples: readonly number[], maxValue: number): number[] {
  const counts = Array.from({ length: Math.max(0, Math.floor(maxValue)) + 1 }, () => 0);
  for (const v of samples) {
    if (Number.isInteger(v) && v >= 0 && v < counts.length) {
      counts[v] += 1;
    }
  }
  return counts;
}

export function sampleMean(samples: readonly number[]): number {
  if (samples.length === 0) {
    return Number.NaN;
  }
  let total = 0;
  for (const v of samples) {
    total += v;
  }
  return total / samples.length;
}

/** 样本方差（除以 m，即“频率版”方差，与理论方差 E(X²)−E(X)² 对应） */
export function sampleVariance(samples: readonly number[]): number {
  if (samples.length === 0) {
    return Number.NaN;
  }
  const mean = sampleMean(samples);
  let total = 0;
  for (const v of samples) {
    total += (v - mean) * (v - mean);
  }
  return total / samples.length;
}
