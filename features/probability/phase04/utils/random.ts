/**
 * 第 21—25 课共用的概率计算与随机模拟工具。
 * 所有函数都是纯函数；随机数发生器 `rng` 由调用方传入（默认 Math.random），
 * 只能在事件处理函数里调用，不能在渲染期间调用（见 Next.js 的 prerender 约束）。
 */

export type Rng = () => number;

/** 浮点比较容差：概率之和与 1 的差小于它就认为“等于 1” */
export const PROB_EPSILON = 1e-9;

/** 把浮点数修约到指定小数位，消除 0.1+0.2=0.30000000000000004 之类的显示误差 */
export function roundTo(value: number, digits = 6): number {
  if (!Number.isFinite(value)) {
    return value;
  }
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** 格式化概率：默认保留 2 位小数，如 0.6 -> "0.60" */
export function fmt(value: number, digits = 2): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return roundTo(value, digits).toFixed(digits);
}

/** 自动选择小数位：至少 2 位（0.1 -> "0.10"），用户输入 4 位小数时保留 4 位 */
export function fmtAuto(value: number): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  const rounded = roundTo(value, 4);
  const decimals = String(rounded).split(".")[1]?.length ?? 0;
  return rounded.toFixed(Math.max(2, decimals));
}

export function fmtPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return `${roundTo(value * 100, digits).toFixed(digits)}%`;
}

export function fmtMoney(value: number): string {
  return `${Math.round(value).toLocaleString("en-US")} 元`;
}

/** 把任意输入限制到 [min, max]；NaN 视为 min */
export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/* ------------------------------------------------------------------ */
/* 分布列的计算                                                        */
/* ------------------------------------------------------------------ */

export function sum(values: readonly number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

export interface PmfCheck {
  /** 概率之和（已修约到 1e-10，避免浮点误差） */
  total: number;
  /** 是否每个概率都 >= 0 且 <= 1 */
  nonNegative: boolean;
  /** 概率之和是否等于 1（允许 PROB_EPSILON 的误差） */
  sumsToOne: boolean;
  /** 同时满足两个条件才算合法的分布列 */
  valid: boolean;
  /** 总和与 1 的差：正数表示多了，负数表示少了 */
  gap: number;
}

/** 检验分布列的两个基本条件：p_i >= 0 和 Σp_i = 1 */
export function checkPmf(probs: readonly number[]): PmfCheck {
  const total = roundTo(sum(probs), 10);
  const nonNegative = probs.every((p) => Number.isFinite(p) && p >= 0 && p <= 1);
  const gap = roundTo(total - 1, 10);
  const sumsToOne = Math.abs(gap) < PROB_EPSILON;
  return { total, nonNegative, sumsToOne, valid: nonNegative && sumsToOne, gap };
}

/** 数学期望 E(X) = Σ x_i p_i */
export function expectation(values: readonly number[], probs: readonly number[]): number {
  return values.reduce((acc, x, i) => acc + x * (probs[i] ?? 0), 0);
}

/** 方差 D(X) = E(X²) - [E(X)]² */
export function variance(values: readonly number[], probs: readonly number[]): number {
  const mean = expectation(values, probs);
  const meanSquare = values.reduce((acc, x, i) => acc + x * x * (probs[i] ?? 0), 0);
  return meanSquare - mean * mean;
}

/**
 * 分布函数 F(x) = P(X ≤ x)：把所有满足 x_i ≤ x 的概率加起来。
 * values 必须从小到大排序。
 */
export function cdfAt(values: readonly number[], probs: readonly number[], x: number): number {
  let total = 0;
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] <= x) {
      total += probs[i] ?? 0;
    }
  }
  return roundTo(total, 10);
}

/** 累计概率数组：第 i 项 = p_0 + … + p_i */
export function cumulative(probs: readonly number[]): number[] {
  let running = 0;
  return probs.map((p) => {
    running += p;
    return roundTo(running, 10);
  });
}

/* ------------------------------------------------------------------ */
/* 随机模拟                                                            */
/* ------------------------------------------------------------------ */

/**
 * 按概率抽样一个取值的下标。
 * 做法：产生 [0,1) 的随机数 u，找到第一个累计概率超过 u 的位置。
 * 边界：概率总和为 0（或为空）时返回 -1；总和不是 1 时按比例归一化。
 */
export function sampleIndex(probs: readonly number[], rng: Rng = Math.random): number {
  const safe = probs.map((p) => (Number.isFinite(p) && p > 0 ? p : 0));
  const total = sum(safe);
  if (safe.length === 0 || total <= 0) {
    return -1;
  }
  const u = rng() * total;
  let running = 0;
  for (let i = 0; i < safe.length; i += 1) {
    running += safe[i];
    if (u < running && safe[i] > 0) {
      return i;
    }
  }
  // 浮点误差兜底：返回最后一个概率大于 0 的位置
  for (let i = safe.length - 1; i >= 0; i -= 1) {
    if (safe[i] > 0) {
      return i;
    }
  }
  return -1;
}

/** 模拟 n 次，返回每个取值出现的次数 */
export function simulateCounts(
  probs: readonly number[],
  n: number,
  rng: Rng = Math.random,
): number[] {
  const counts = probs.map(() => 0);
  const times = Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
  for (let k = 0; k < times; k += 1) {
    const index = sampleIndex(probs, rng);
    if (index >= 0) {
      counts[index] += 1;
    }
  }
  return counts;
}

/** 标准正态随机数（Box–Muller 方法） */
export function sampleStandardNormal(rng: Rng = Math.random): number {
  // 1 - rng() 落在 (0, 1]，避免 log(0)
  const u1 = 1 - rng();
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/* ------------------------------------------------------------------ */
/* 第 21 课：每日销售额                                                 */
/* ------------------------------------------------------------------ */

/** 便利店 5 天的真实记录（第 21 课数据表） */
export const WEEK_SALES: readonly { day: string; sales: number }[] = [
  { day: "周一", sales: 3200 },
  { day: "周二", sales: 2800 },
  { day: "周三", sales: 4100 },
  { day: "周四", sales: 3500 },
  { day: "周五", sales: 5000 },
];

/** 模拟假设：销售额近似服从均值 3720（5 天平均）、标准差 700 的正态分布 */
export const SALES_MEAN = 3720;
export const SALES_SD = 700;
export const SALES_MIN = 1500;
export const SALES_MAX = 6500;

/** 随机生成一天的销售额：取整到 10 元，并限制在 [1500, 6500] 内 */
export function sampleDailySales(rng: Rng = Math.random): number {
  const raw = SALES_MEAN + SALES_SD * sampleStandardNormal(rng);
  const rounded = Math.round(raw / 10) * 10;
  return clamp(rounded, SALES_MIN, SALES_MAX);
}

export interface SalesStats {
  count: number;
  mean: number;
  max: number;
  min: number;
}

/** 销售额统计；没有数据时返回 NaN，界面显示“—” */
export function salesStats(values: readonly number[]): SalesStats {
  if (values.length === 0) {
    return { count: 0, mean: Number.NaN, max: Number.NaN, min: Number.NaN };
  }
  return {
    count: values.length,
    mean: sum(values) / values.length,
    max: Math.max(...values),
    min: Math.min(...values),
  };
}

/* ------------------------------------------------------------------ */
/* 第 22 课：设备故障次数                                               */
/* ------------------------------------------------------------------ */

/** 取值 0—5 次故障，对应的概率（模拟假设，和为 1） */
export const FAULT_VALUES = [0, 1, 2, 3, 4, 5] as const;
export const FAULT_PROBS: readonly number[] = [0.3, 0.35, 0.2, 0.1, 0.04, 0.01];

/** 第 22 课“观察实际数据”：20 天的故障次数记录 */
export const FAULT_RECORD: readonly number[] = [
  1, 0, 2, 1, 0, 3, 1, 2, 0, 1, 4, 1, 0, 2, 1, 0, 3, 2, 1, 0,
];

/** 统计取值 0..maxValue 各出现多少次 */
export function countValues(values: readonly number[], maxValue: number): number[] {
  const counts = Array.from({ length: maxValue + 1 }, () => 0);
  for (const v of values) {
    if (Number.isInteger(v) && v >= 0 && v <= maxValue) {
      counts[v] += 1;
    }
  }
  return counts;
}

/* ------------------------------------------------------------------ */
/* 第 23、24 课：销售数量分布列                                          */
/* ------------------------------------------------------------------ */

export const SALES_COUNT_VALUES = [0, 1, 2, 3, 4] as const;
export const DEFAULT_SALES_PROBS: readonly number[] = [0.1, 0.2, 0.3, 0.25, 0.15];

/* ------------------------------------------------------------------ */
/* 第 25 课：伯努利试验                                                 */
/* ------------------------------------------------------------------ */

export interface InspectionResult {
  /** results[i] === 1 表示第 i+1 件合格 */
  results: Uint8Array;
  /** prefix[k] = 前 k 件中合格的数量（长度 n+1） */
  prefix: Uint32Array;
}

/** 检测 n 件产品，每件独立地以概率 p 合格。p 会被限制在 [0,1]，n 会被取整 */
export function inspectProducts(
  p: number,
  n: number,
  rng: Rng = Math.random,
): InspectionResult {
  const safeP = clamp(p, 0, 1);
  const count = Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
  const results = new Uint8Array(count);
  const prefix = new Uint32Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    // rng() ∈ [0,1)，所以 p=0 永远不合格，p=1 永远合格
    results[i] = rng() < safeP ? 1 : 0;
    prefix[i + 1] = prefix[i] + results[i];
  }
  return { results, prefix };
}

/** 伯努利分布的概率质量函数 P(X=x)=p^x (1-p)^(1-x)，x 只能是 0 或 1 */
export function bernoulliPmf(p: number, x: number): number {
  if (x !== 0 && x !== 1) {
    return 0;
  }
  return x === 1 ? p : 1 - p;
}

export function bernoulliMean(p: number): number {
  return p;
}

export function bernoulliVariance(p: number): number {
  return p * (1 - p);
}
