/**
 * 蒙特卡洛估计工具：圆周率、硬币、二维产品合格。
 */
import { normalCdf } from "../../phase07/utils/normal";
import { clamp, createRng, randomSeed, sampleNormal, safe, type Rng } from "./statistics";

export interface McEstimate {
  n: number;
  hits: number;
  estimate: number;
  se: number;
  error: number;
}

export function mcSe(estimate: number, n: number): number {
  const nn = Math.max(1, Math.floor(safe(n, 1)));
  const p = clamp(safe(estimate), 0, 1);
  return Math.sqrt((p * (1 - p)) / nn);
}

export function emptyEstimate(): McEstimate {
  return { n: 0, hits: 0, estimate: 0, se: 0, error: 0 };
}

export function mergeEstimate(prev: McEstimate, hitsAdd: number, nAdd: number, truth: number): McEstimate {
  const n = prev.n + Math.max(0, nAdd);
  const hits = prev.hits + Math.max(0, hitsAdd);
  const estimate = n > 0 ? hits / n : 0;
  const se = mcSe(estimate, n);
  return { n, hits, estimate, se, error: Math.abs(estimate - truth) };
}

/** 单位正方形 [−1,1]² 内切圆：π ≈ 4 · (圆内点数 / 总点数) */
export function runPiBatch(count: number, rng: Rng): { hits: number; points: { x: number; y: number; inside: boolean }[] } {
  const N = clamp(Math.floor(safe(count)), 0, 50000);
  let hits = 0;
  const points: { x: number; y: number; inside: boolean }[] = [];
  const keepAll = N <= 2000;
  for (let i = 0; i < N; i += 1) {
    const x = 2 * rng() - 1;
    const y = 2 * rng() - 1;
    const inside = x * x + y * y <= 1;
    if (inside) hits += 1;
    if (keepAll || i % Math.ceil(N / 1500) === 0) {
      points.push({ x, y, inside });
    }
  }
  return { hits, points };
}

export function piTruth(): number {
  return Math.PI;
}

export function piEstimateFromHits(hits: number, n: number): number {
  return n > 0 ? (4 * hits) / n : 0;
}

export function runCoinBatch(count: number, p: number, rng: Rng): number {
  const N = clamp(Math.floor(safe(count)), 0, 100000);
  const pp = clamp(p, 0, 1);
  let hits = 0;
  for (let i = 0; i < N; i += 1) {
    if (rng() < pp) hits += 1;
  }
  return hits;
}

export interface ProductSpec {
  lengthMu: number;
  lengthSigma: number;
  widthMu: number;
  widthSigma: number;
  lengthLo: number;
  lengthHi: number;
  widthLo: number;
  widthHi: number;
}

export function productPassTheory(spec: ProductSpec): number {
  // 独立假设：P(L合格)·P(W合格)
  const pL = normalCdf(spec.lengthHi, spec.lengthMu, spec.lengthSigma) - normalCdf(spec.lengthLo, spec.lengthMu, spec.lengthSigma);
  const pW = normalCdf(spec.widthHi, spec.widthMu, spec.widthSigma) - normalCdf(spec.widthLo, spec.widthMu, spec.widthSigma);
  return clamp(pL * pW, 0, 1);
}

export function runProductBatch(
  count: number,
  spec: ProductSpec,
  rng: Rng,
): { hits: number; points: { length: number; width: number; pass: boolean }[] } {
  const N = clamp(Math.floor(safe(count)), 0, 50000);
  let hits = 0;
  const points: { length: number; width: number; pass: boolean }[] = [];
  const keepAll = N <= 2000;
  for (let i = 0; i < N; i += 1) {
    const length = sampleNormal(spec.lengthMu, spec.lengthSigma, rng);
    const width = sampleNormal(spec.widthMu, spec.widthSigma, rng);
    const pass =
      length >= spec.lengthLo &&
      length <= spec.lengthHi &&
      width >= spec.widthLo &&
      width <= spec.widthHi;
    if (pass) hits += 1;
    if (keepAll || i % Math.ceil(N / 1500) === 0) {
      points.push({ length, width, pass });
    }
  }
  return { hits, points };
}

/** 分批执行：每批 batchSize，用 requestAnimationFrame 让出主线程 */
export async function runInBatches(
  total: number,
  batchSize: number,
  onBatch: (batchCount: number, rng: Rng) => void,
  seed?: number,
): Promise<void> {
  const T = clamp(Math.floor(safe(total)), 0, 200000);
  const B = clamp(Math.floor(safe(batchSize)), 1, 20000);
  let left = T;
  let rng = createRng(seed ?? randomSeed());
  while (left > 0) {
    const take = Math.min(B, left);
    onBatch(take, rng);
    left -= take;
    if (left > 0) {
      await new Promise<void>((resolve) => {
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => resolve());
        } else {
          setTimeout(resolve, 0);
        }
      });
      // 每批换新种子，避免长序列相关性观感（仍是真实伪随机）
      rng = createRng(randomSeed());
    }
  }
}

export type HistoryPoint = { n: number; estimate: number; truth: number };

export function appendHistory(
  history: HistoryPoint[],
  n: number,
  estimate: number,
  truth: number,
  maxPoints = 80,
): HistoryPoint[] {
  const next = [...history, { n, estimate, truth }];
  if (next.length <= maxPoints) return next;
  const step = Math.ceil(next.length / maxPoints);
  return next.filter((_, i) => i % step === 0 || i === next.length - 1);
}
