/**
 * 第 97 课：信息熵 H(X) = −Σ pᵢ log₂ pᵢ（单位 bit），约定 0·log₂0 = 0。
 */
import type { Rng } from "../../phase14/utils/random";

export const SUM_TOL = 1e-9;

/** 单个结果的信息量 −log₂ p；p = 0 时返回 Infinity（该结果不会发生） */
export function selfInformation(p: number): number {
  return p > 0 ? -Math.log2(p) : Number.POSITIVE_INFINITY;
}

/** 某一项对熵的贡献 −p log₂ p；p = 0 时按约定为 0 */
export function entropyTerm(p: number): number {
  return p > 0 ? -p * Math.log2(p) : 0;
}

export function entropy(probs: readonly number[]): number {
  const h = probs.reduce((s, p) => s + entropyTerm(p), 0);
  return Math.abs(h) < 1e-15 ? 0 : h;
}

export function binaryEntropy(p: number): number {
  return entropy([p, 1 - p]);
}

export function maxEntropy(n: number): number {
  return n > 0 ? Math.log2(n) : 0;
}

export function validateDistribution(probs: readonly number[]): string[] {
  const errors: string[] = [];
  if (probs.length < 2) errors.push("至少需要 2 种结果");
  probs.forEach((p, i) => {
    if (!Number.isFinite(p)) errors.push(`第 ${i + 1} 项不是数字`);
    else if (p < 0) errors.push(`第 ${i + 1} 项概率为负数`);
    else if (p > 1) errors.push(`第 ${i + 1} 项概率大于 1`);
  });
  const sum = probs.reduce((s, p) => s + (Number.isFinite(p) ? p : 0), 0);
  if (errors.length === 0 && Math.abs(sum - 1) > 1e-6) errors.push(`概率之和为 ${sum.toFixed(6)}，必须等于 1（可以点“归一化”）`);
  return errors;
}

/** 把非负权重按比例缩放成和为 1；全为 0 时返回均匀分布 */
export function normalize(weights: readonly number[]): number[] {
  const w = weights.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const s = w.reduce((a, b) => a + b, 0);
  return s > 0 ? w.map((v) => v / s) : w.map(() => 1 / w.length);
}

/**
 * 把第 k 项设为 x，其余各项按原来的相对比例分配剩下的 1 − x。
 * 其余项全为 0 时平均分配。
 */
export function setComponent(probs: readonly number[], k: number, x: number): number[] {
  const v = Math.min(1, Math.max(0, x));
  const rest = probs.reduce((s, p, i) => (i === k ? s : s + p), 0);
  const others = probs.length - 1;
  return probs.map((p, i) => (i === k ? v : rest > 0 ? (p / rest) * (1 - v) : (1 - v) / others));
}

/** 熵随第 k 项概率变化的曲线（其余项按比例） */
export function entropyCurve(probs: readonly number[], k: number, points = 101): { x: number; h: number }[] {
  return Array.from({ length: points }, (_, i) => {
    const x = i / (points - 1);
    return { x, h: entropy(setComponent(probs, k, x)) };
  });
}

export interface HuffmanResult {
  /** 每个结果的二进制编码（概率为 0 的结果不编码，为空字符串） */
  codes: string[];
  lengths: number[];
  /** 平均编码长度 Σ pᵢ·lᵢ（= 平均需要问几个“是/否”问题） */
  average: number;
}

/** 霍夫曼编码：平均长度 L 满足 H ≤ L < H + 1 */
export function huffman(probs: readonly number[]): HuffmanResult {
  const codes = probs.map(() => "");
  type Node = { p: number; members: number[]; order: number };
  let nodes: Node[] = probs.map((p, i) => ({ p, members: [i], order: i })).filter((n) => n.p > 0);
  if (nodes.length === 1) {
    codes[nodes[0].members[0]] = "";
  }
  let order = probs.length;
  while (nodes.length > 1) {
    nodes = nodes.sort((a, b) => a.p - b.p || a.order - b.order);
    const [a, b] = nodes;
    a.members.forEach((m) => (codes[m] = `0${codes[m]}`));
    b.members.forEach((m) => (codes[m] = `1${codes[m]}`));
    nodes = [{ p: a.p + b.p, members: [...a.members, ...b.members], order: order++ }, ...nodes.slice(2)];
  }
  const lengths = codes.map((c) => c.length);
  const average = probs.reduce((s, p, i) => s + p * lengths[i], 0);
  return { codes, lengths, average };
}

/** 按分布抽样 n 次，返回各结果出现次数 */
export function sampleCounts(probs: readonly number[], n: number, rng: Rng): number[] {
  const counts = probs.map(() => 0);
  const cum: number[] = [];
  probs.reduce((s, p, i) => (cum[i] = s + p), 0);
  for (let t = 0; t < n; t += 1) {
    const u = rng() * cum[cum.length - 1];
    let i = cum.findIndex((c) => u < c);
    if (i < 0) i = probs.length - 1;
    counts[i] += 1;
  }
  return counts;
}

export function frequencies(counts: readonly number[]): number[] {
  const n = counts.reduce((a, b) => a + b, 0);
  return counts.map((c) => (n > 0 ? c / n : 0));
}

export interface ParsedDistribution {
  labels: string[];
  values: number[];
  errors: string[];
}

/** CSV：结果名称,概率或次数（第一行可以是表头）。由调用方决定是否归一化 */
export function parseDistributionCsv(lines: readonly string[][]): ParsedDistribution {
  const labels: string[] = [];
  const values: number[] = [];
  const errors: string[] = [];
  lines.forEach((cells, idx) => {
    if (idx === 0 && !Number.isFinite(Number(cells[1]))) return;
    const v = Number(cells[1]);
    if (cells.length < 2 || !Number.isFinite(v) || v < 0) {
      errors.push(`第 ${idx + 1} 行无效（需要：结果名称,非负数值）`);
      return;
    }
    labels.push(cells[0] || `结果${labels.length + 1}`);
    values.push(v);
  });
  return { labels, values, errors };
}
