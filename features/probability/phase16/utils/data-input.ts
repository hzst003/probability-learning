/**
 * 第 81—85 课共用：解析用户输入的数据、生成随机样本、基础统计量。
 */
import { normal, type Rng } from "../../phase14/utils/random";

export interface ParsedList {
  values: number[];
  /** 无法识别的片段 */
  invalid: string[];
}

/** 解析以逗号、空格、换行、顿号或分号分隔的数字列表 */
export function parseNumberList(text: string): ParsedList {
  const values: number[] = [];
  const invalid: string[] = [];
  for (const token of text.split(/[\s,，、;；]+/)) {
    if (token === "") continue;
    const v = Number(token);
    if (Number.isFinite(v)) values.push(v);
    else invalid.push(token);
  }
  return { values, invalid };
}

export function formatList(values: readonly number[], digits = 2): string {
  return values.map((v) => String(Math.round(v * 10 ** digits) / 10 ** digits)).join(", ");
}

export function meanOf(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  let s = 0;
  for (const v of values) s += v;
  return s / values.length;
}

/** 样本方差（除以 n − 1）；n < 2 返回 NaN */
export function varianceOf(values: readonly number[]): number {
  const n = values.length;
  if (n < 2) return Number.NaN;
  const m = meanOf(values);
  let ss = 0;
  for (const v of values) ss += (v - m) ** 2;
  return ss / (n - 1);
}

export function sdOf(values: readonly number[]): number {
  return Math.sqrt(varianceOf(values));
}

export function medianOf(values: readonly number[]): number {
  const n = values.length;
  if (n === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return n % 2 === 1 ? sorted[(n - 1) / 2] : 0.5 * (sorted[n / 2 - 1] + sorted[n / 2]);
}

/** 从 N(μ, σ²) 生成 n 个数据并四舍五入到 digits 位小数 */
export function randomNormalSample(n: number, mu: number, sigma: number, rng: Rng, digits = 2): number[] {
  const f = 10 ** digits;
  return Array.from({ length: Math.max(0, Math.floor(n)) }, () => Math.round(normal(mu, sigma, rng) * f) / f);
}

/**
 * 生成均值恰好为 mu（保留 2 位小数后仍精确）、标准差约为 sigma 的教学样本：
 * 先生成正态随机数，再标准化、缩放，最后在“百分之一毫米”整数上修正总和。
 */
export function exactMeanSample(n: number, mu: number, sigma: number, rng: Rng): number[] {
  const raw = Array.from({ length: n }, () => normal(0, 1, rng));
  const m = meanOf(raw);
  const s = sdOf(raw) || 1;
  const cents = raw.map((z) => Math.round((mu + (sigma * (z - m)) / s) * 100));
  const target = Math.round(mu * 100 * n);
  let diff = target - cents.reduce((a, b) => a + b, 0);
  let i = 0;
  while (diff !== 0 && n > 0) {
    const step = diff > 0 ? 1 : -1;
    cents[i % n] += step;
    diff -= step;
    i += 1;
  }
  return cents.map((c) => c / 100);
}
