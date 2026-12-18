/**
 * 第 71—72 课：总体生成与四种抽样方法（简单随机 / 系统 / 分层 / 整群）。
 */
import { createRng, normal, randomInt, sampleIndices, type Rng } from "./random";
import { mean, sampleStd } from "./statistics";

/** 生成 N 件产品的长度（正态总体，单位 mm） */
export function generateLengths(N: number, mu: number, sigma: number, seed: number): number[] {
  const rng = createRng(seed);
  const count = Math.max(0, Math.floor(N));
  return Array.from({ length: count }, () => normal(mu, sigma, rng));
}

/** 按下标取出样本值 */
export function pick(values: readonly number[], indices: readonly number[]): number[] {
  return indices.map((i) => values[i]);
}

export type ShiftId = "morning" | "afternoon" | "night";

export interface ShiftInfo {
  id: ShiftId;
  label: string;
  /** 该班次产品的真实平均长度（设备状态不同导致略有差别） */
  mu: number;
  sigma: number;
  /** 被抽中时的颜色 */
  color: string;
  /** 未被抽中时的底色 */
  light: string;
}

export const SHIFTS: readonly ShiftInfo[] = [
  { id: "morning", label: "上午班", mu: 100.4, sigma: 0.8, color: "#2563EB", light: "#DBEAFE" },
  { id: "afternoon", label: "下午班", mu: 100.0, sigma: 0.8, color: "#0D9488", light: "#CCFBF1" },
  { id: "night", label: "晚班", mu: 99.2, sigma: 0.8, color: "#9333EA", light: "#F3E8FF" },
];

export type ShiftSizes = Record<ShiftId, number>;

export const DEFAULT_SHIFT_SIZES: ShiftSizes = { morning: 4000, afternoon: 3500, night: 2500 };

export interface Product {
  index: number;
  shift: ShiftId;
  /** 生产批次编号（全局编号，班次之间不混批） */
  batch: number;
  length: number;
}

export interface ShiftPopulation {
  products: Product[];
  /** 每个批次包含的产品下标 */
  batches: number[][];
  batchShift: ShiftId[];
  /** 每个班次（层）包含的产品下标，顺序与 SHIFTS 相同 */
  groups: number[][];
}

/** 同一批次共用的设备偏移的标准差（mm），使同批产品彼此更相似 */
export const BATCH_EFFECT_SD = 0.3;

/** 依次生产上午、下午、晚班产品；每 batchSize 件为一个批次 */
export function generateShiftPopulation(sizes: ShiftSizes, batchSize: number, seed: number): ShiftPopulation {
  const rng = createRng(seed);
  const B = Math.max(1, Math.floor(batchSize));
  const products: Product[] = [];
  const batches: number[][] = [];
  const batchShift: ShiftId[] = [];
  const groups: number[][] = [];
  for (const shift of SHIFTS) {
    const count = Math.max(0, Math.floor(sizes[shift.id]));
    const group: number[] = [];
    groups.push(group);
    let batchOffset = 0;
    for (let i = 0; i < count; i += 1) {
      if (i % B === 0) {
        batches.push([]);
        batchShift.push(shift.id);
        batchOffset = normal(0, BATCH_EFFECT_SD, rng);
      }
      const index = products.length;
      batches[batches.length - 1].push(index);
      group.push(index);
      products.push({
        index,
        shift: shift.id,
        batch: batches.length - 1,
        length: normal(shift.mu + batchOffset, shift.sigma, rng),
      });
    }
  }
  return { products, batches, batchShift, groups };
}

/** 按班次规模加权得到的总体真实均值 */
export function populationMean(products: readonly Product[]): number {
  return mean(products.map((p) => p.length));
}

/** 按比例分配样本量（最大余数法），保证总和恰为 n 且不超过各层容量 */
export function proportionalAllocation(sizes: readonly number[], n: number): number[] {
  const N = sizes.reduce((s, v) => s + v, 0);
  const target = Math.max(0, Math.min(N, Math.floor(n)));
  if (N === 0 || target === 0) return sizes.map(() => 0);
  const exact = sizes.map((size) => (size / N) * target);
  const alloc = exact.map((x, i) => Math.min(sizes[i], Math.floor(x)));
  let remaining = target - alloc.reduce((s, v) => s + v, 0);
  const order = exact.map((x, i) => ({ i, frac: x - Math.floor(x) })).sort((a, b) => b.frac - a.frac);
  while (remaining > 0) {
    let progressed = false;
    for (const { i } of order) {
      if (remaining === 0) break;
      if (alloc[i] < sizes[i]) {
        alloc[i] += 1;
        remaining -= 1;
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  return alloc;
}

export type SamplingMethod = "simple" | "systematic" | "stratified" | "cluster";

export const METHOD_LABELS: Record<SamplingMethod, string> = {
  simple: "简单随机抽样",
  systematic: "系统抽样",
  stratified: "分层抽样",
  cluster: "整群抽样",
};

export interface SampleDraw {
  method: SamplingMethod;
  indices: number[];
  /** 系统抽样：间隔 k 与随机起点（从 1 开始编号） */
  interval?: number;
  start?: number;
  /** 分层抽样：各班次分配到的件数 */
  allocation?: number[];
  /** 整群抽样：被选中的批次编号 */
  clusters?: number[];
}

export function simpleRandomSample(N: number, n: number, rng: Rng): number[] {
  return sampleIndices(N, n, rng);
}

/** 系统抽样：k = ⌊N/n⌋，起点在 1…k 中随机，之后每隔 k 件抽一件 */
export function systematicSample(N: number, n: number, rng: Rng): { indices: number[]; interval: number; start: number } {
  const count = Math.max(0, Math.min(N, Math.floor(n)));
  if (count === 0) return { indices: [], interval: 0, start: 0 };
  const k = Math.max(1, Math.floor(N / count));
  const start = randomInt(0, k - 1, rng);
  const indices: number[] = [];
  for (let i = 0; i < count; i += 1) indices.push(start + i * k);
  return { indices, interval: k, start: start + 1 };
}

export function drawSample(pop: ShiftPopulation, method: SamplingMethod, n: number, rng: Rng): SampleDraw {
  const N = pop.products.length;
  if (method === "simple") {
    return { method, indices: simpleRandomSample(N, n, rng) };
  }
  if (method === "systematic") {
    const { indices, interval, start } = systematicSample(N, n, rng);
    return { method, indices, interval, start };
  }
  if (method === "stratified") {
    const allocation = proportionalAllocation(
      pop.groups.map((g) => g.length),
      n,
    );
    const indices: number[] = [];
    pop.groups.forEach((group, gi) => {
      for (const local of sampleIndices(group.length, allocation[gi], rng)) indices.push(group[local]);
    });
    indices.sort((a, b) => a - b);
    return { method, indices, allocation };
  }
  const batchCount = pop.batches.length;
  const avgBatch = batchCount > 0 ? N / batchCount : 1;
  const m = Math.max(1, Math.min(batchCount, Math.round(Math.min(N, n) / avgBatch)));
  const clusters = sampleIndices(batchCount, m, rng);
  const indices = clusters.flatMap((c) => pop.batches[c]).sort((a, b) => a - b);
  return { method, indices, clusters };
}

/** 样本中各班次的件数，顺序与 SHIFTS 相同 */
export function shiftComposition(pop: ShiftPopulation, indices: readonly number[]): number[] {
  const order: Record<ShiftId, number> = { morning: 0, afternoon: 1, night: 2 };
  const counts = SHIFTS.map(() => 0);
  for (const i of indices) counts[order[pop.products[i].shift]] += 1;
  return counts;
}

export interface MethodComparisonRow {
  method: SamplingMethod;
  label: string;
  /** 平均实际样本量 */
  avgSize: number;
  /** 样本均值的平均值 */
  meanOfMeans: number;
  /** 样本均值的标准差（越小越稳定） */
  sdOfMeans: number;
  /** 样本构成与总体构成的最大比例偏差（平均） */
  avgShareGap: number;
  /** 至少缺失一个班次的样本所占比例 */
  missingShiftRate: number;
}

/** 四种方法各重复 reps 次，比较估计稳定性与样本构成 */
export function compareMethods(pop: ShiftPopulation, n: number, reps: number, seed: number): MethodComparisonRow[] {
  const rng = createRng(seed);
  const N = pop.products.length;
  const popShares = shiftComposition(
    pop,
    pop.products.map((p) => p.index),
  ).map((c) => (N > 0 ? c / N : 0));
  const methods: SamplingMethod[] = ["simple", "systematic", "stratified", "cluster"];
  return methods.map((method) => {
    const means: number[] = [];
    let sizeSum = 0;
    let gapSum = 0;
    let missing = 0;
    for (let r = 0; r < reps; r += 1) {
      const draw = drawSample(pop, method, n, rng);
      const size = draw.indices.length;
      sizeSum += size;
      means.push(mean(draw.indices.map((i) => pop.products[i].length)));
      const comp = shiftComposition(pop, draw.indices);
      let gap = 0;
      comp.forEach((c, k) => {
        gap = Math.max(gap, Math.abs((size > 0 ? c / size : 0) - popShares[k]));
      });
      if (comp.some((c, k) => c === 0 && popShares[k] > 0)) missing += 1;
      gapSum += gap;
    }
    return {
      method,
      label: METHOD_LABELS[method],
      avgSize: sizeSum / reps,
      meanOfMeans: mean(means),
      sdOfMeans: sampleStd(means),
      avgShareGap: gapSum / reps,
      missingShiftRate: missing / reps,
    };
  });
}
