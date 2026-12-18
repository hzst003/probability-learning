/**
 * 第 93 课：齐次泊松过程（呼叫中心来电）。
 * 统一以“分钟”为内部时间单位：rate = 每分钟平均来电数 λ，
 * 长度为 s 分钟的区间内来电数 N(s) ~ Poisson(λs)，相邻来电间隔 T ~ Exponential(λ)。
 */
import type { Rng } from "../../phase14/utils/random";

export type TimeUnit = "second" | "minute" | "hour";

export const UNIT_LABEL: Record<TimeUnit, string> = { second: "秒", minute: "分钟", hour: "小时" };
export const MINUTES_PER_UNIT: Record<TimeUnit, number> = { second: 1 / 60, minute: 1, hour: 60 };

export function toMinutes(value: number, unit: TimeUnit): number {
  return value * MINUTES_PER_UNIT[unit];
}

/** 区间内的平均来电数：λ（每分钟） × 区间长度（分钟） */
export function meanCount(ratePerMinute: number, minutes: number): number {
  return ratePerMinute * minutes;
}

const LOG_FACT: number[] = [0];
export function logFactorial(k: number): number {
  for (let i = LOG_FACT.length; i <= k; i += 1) LOG_FACT[i] = LOG_FACT[i - 1] + Math.log(i);
  return LOG_FACT[k];
}

export function factorial(k: number): number {
  let f = 1;
  for (let i = 2; i <= k; i += 1) f *= i;
  return f;
}

/** P(X = k) = e^{−m} m^k / k!（对数形式计算，避免大数溢出） */
export function poissonPmf(k: number, m: number): number {
  if (!Number.isInteger(k) || k < 0 || !(m >= 0) || !Number.isFinite(m)) return 0;
  if (m === 0) return k === 0 ? 1 : 0;
  return Math.exp(-m + k * Math.log(m) - logFactorial(k));
}

export function poissonCdf(k: number, m: number): number {
  let s = 0;
  for (let i = 0; i <= k; i += 1) s += poissonPmf(i, m);
  return Math.min(1, s);
}

/** 覆盖绝大部分概率的 k 上限（右尾 < 1e-4） */
export function poissonUpper(m: number): number {
  let k = Math.max(5, Math.ceil(m));
  while (1 - poissonCdf(k, m) > 1e-4 && k < 2000) k += 1;
  return k;
}

/** 指数分布 */
export function exponentialPdf(t: number, rate: number): number {
  return t < 0 ? 0 : rate * Math.exp(-rate * t);
}
export function exponentialSurvival(t: number, rate: number): number {
  return t < 0 ? 1 : Math.exp(-rate * t);
}

/** 逆变换法抽取指数分布：T = −ln(1 − U) / λ */
export function sampleExponential(rate: number, rng: Rng): number {
  return -Math.log(1 - rng()) / rate;
}

/** [0, total) 分钟内的来电时刻（分钟） */
export function simulateArrivals(ratePerMinute: number, totalMinutes: number, rng: Rng, maxEvents = 200000): number[] {
  const times: number[] = [];
  if (!(ratePerMinute > 0) || !(totalMinutes > 0)) return times;
  let t = sampleExponential(ratePerMinute, rng);
  while (t < totalMinutes && times.length < maxEvents) {
    times.push(t);
    t += sampleExponential(ratePerMinute, rng);
  }
  return times;
}

/** 把 [0, total) 切成长度为 width 的完整小区间，统计每个区间的来电数 */
export function countsPerWindow(times: readonly number[], totalMinutes: number, width: number): number[] {
  const bins = Math.max(0, Math.floor(totalMinutes / width + 1e-9));
  const counts = new Array(bins).fill(0);
  times.forEach((t) => {
    const b = Math.floor(t / width);
    if (b < bins) counts[b] += 1;
  });
  return counts;
}

/** 相邻来电之间的等待时间（第一个间隔从 0 时刻算起） */
export function interArrivalGaps(times: readonly number[]): number[] {
  return times.map((t, i) => (i === 0 ? t : t - times[i - 1]));
}

/**
 * 重复实验：每次独立模拟一个长度为 windowMinutes 的区间，记录来电数，
 * 返回各来电数出现的频率（下标 = 来电数）。
 */
export function repeatedCounts(ratePerMinute: number, windowMinutes: number, reps: number, rng: Rng): number[] {
  const tally: number[] = [];
  for (let r = 0; r < reps; r += 1) {
    let k = 0;
    let t = sampleExponential(ratePerMinute, rng);
    while (t < windowMinutes) {
      k += 1;
      t += sampleExponential(ratePerMinute, rng);
    }
    tally[k] = (tally[k] ?? 0) + 1;
  }
  return Array.from({ length: tally.length }, (_, k) => tally[k] ?? 0);
}

export function validatePoissonParams(p: { rate: number; total: number; reps: number; window: number; k: number }): string[] {
  const errors: string[] = [];
  if (!(p.rate > 0) || p.rate > 100) errors.push("每分钟平均来电数需在 0～100 之间（且大于 0）");
  if (!(p.total > 0) || p.total > 600) errors.push("模拟总时间需在 0～600 分钟之间");
  if (!Number.isInteger(p.reps) || p.reps < 10 || p.reps > 20000) errors.push("重复次数需为 10～20000 的整数");
  if (!(p.window > 0)) errors.push("时间区间长度必须大于 0");
  if (p.rate * p.window > 500) errors.push("区间内平均来电数超过 500，请缩短区间或降低到达率");
  if (!Number.isInteger(p.k) || p.k < 0) errors.push("电话数量 k 必须是非负整数");
  return errors;
}
