/**
 * 二维数值积分与 Monte Carlo：用于联合密度下的区域概率。
 * 矩形域用嵌套复合 Simpson；圆盘用极坐标截断后的嵌套 Simpson。
 */
import { clamp, clamp01, createSeededRng, safe, simpson, type Rng } from "../../phase06/utils/continuous";
import {
  type BivariateNormalParams,
  bivariateNormalPdf,
  inDisk,
  inRect,
  sampleBivariateNormal,
  sanitizeParams,
} from "./bivariate";

export interface RectRegion {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface DiskRegion {
  cx: number;
  cy: number;
  r: number;
}

export interface IntegralMeta {
  /** x 方向 Simpson 分段数 */
  segmentsX: number;
  /** 内层 y 积分分段数 */
  segmentsY: number;
  /** 说明文字 */
  note: string;
}

const DEFAULT_SEG_X = 80;
const DEFAULT_SEG_Y = 80;

function orderedRect(rect: RectRegion): { loX: number; hiX: number; loY: number; hiY: number } {
  return {
    loX: Math.min(safe(rect.a), safe(rect.b)),
    hiX: Math.max(safe(rect.a), safe(rect.b)),
    loY: Math.min(safe(rect.c), safe(rect.d)),
    hiY: Math.max(safe(rect.c), safe(rect.d)),
  };
}

/**
 * P(a≤X≤b, c≤Y≤d) = ∬_R f(x,y) dx dy
 * 外层对 x 用 Simpson，内层对固定 x 的 y 积分也用 Simpson。
 */
export function rectProb(
  raw: Partial<BivariateNormalParams>,
  rect: RectRegion,
  segmentsX = DEFAULT_SEG_X,
  segmentsY = DEFAULT_SEG_Y,
): { value: number; meta: IntegralMeta } {
  const p = sanitizeParams(raw);
  const { loX, hiX, loY, hiY } = orderedRect(rect);
  if (!(hiX > loX) || !(hiY > loY)) {
    return {
      value: 0,
      meta: {
        segmentsX: 0,
        segmentsY: 0,
        note: "矩形边长为零或无效，概率记为 0。",
      },
    };
  }
  const sx = Math.max(2, Math.round(segmentsX / 2) * 2);
  const sy = Math.max(2, Math.round(segmentsY / 2) * 2);
  const value = clamp01(
    simpson(
      (x) =>
        simpson((y) => bivariateNormalPdf(x, y, p), loY, hiY, sy),
      loX,
      hiX,
      sx,
    ),
  );
  return {
    value,
    meta: {
      segmentsX: sx,
      segmentsY: sy,
      note: `嵌套复合 Simpson：x 方向 ${sx} 段、y 方向 ${sy} 段；积分区间为闭合矩形 [${loX}, ${hiX}] × [${loY}, ${hiY}]。光滑密度下相对误差通常远小于 1e-4。`,
    },
  };
}

/**
 * 圆盘概率：对圆外接正方形做嵌套 Simpson，圆外密度按 0 处理。
 */
export function diskProb(
  raw: Partial<BivariateNormalParams>,
  disk: DiskRegion,
  segmentsX = DEFAULT_SEG_X,
  segmentsY = DEFAULT_SEG_Y,
): { value: number; meta: IntegralMeta } {
  const p = sanitizeParams(raw);
  const cx = safe(disk.cx);
  const cy = safe(disk.cy);
  const r = Math.max(0, safe(disk.r));
  if (!(r > 0)) {
    return {
      value: 0,
      meta: { segmentsX: 0, segmentsY: 0, note: "半径无效，概率记为 0。" },
    };
  }
  const loX = cx - r;
  const hiX = cx + r;
  const loY = cy - r;
  const hiY = cy + r;
  const sx = Math.max(2, Math.round(segmentsX / 2) * 2);
  const sy = Math.max(2, Math.round(segmentsY / 2) * 2);
  const value = clamp01(
    simpson(
      (x) =>
        simpson(
          (y) => (inDisk({ x, y }, cx, cy, r) ? bivariateNormalPdf(x, y, p) : 0),
          loY,
          hiY,
          sy,
        ),
      loX,
      hiX,
      sx,
    ),
  );
  return {
    value,
    meta: {
      segmentsX: sx,
      segmentsY: sy,
      note: `圆盘中心 (${cx}, ${cy})、半径 ${r}；在外接正方形上嵌套 Simpson（圆外取 0），分段 ${sx}×${sy}。`,
    },
  };
}

/** 全平面近似归一化检验：在 μ±kσ 矩形上积分，应接近 1 */
export function totalMassApprox(
  raw: Partial<BivariateNormalParams>,
  kSigma = 5,
  segments = 60,
): number {
  const p = sanitizeParams(raw);
  const k = clamp(safe(kSigma, 5), 2, 8);
  return rectProb(
    p,
    {
      a: p.muX - k * p.sigmaX,
      b: p.muX + k * p.sigmaX,
      c: p.muY - k * p.sigmaY,
      d: p.muY + k * p.sigmaY,
    },
    segments,
    segments,
  ).value;
}

export interface MonteCarloResult {
  n: number;
  hits: number;
  rate: number;
  seed: number;
}

/** Monte Carlo：从联合正态采样，统计落入矩形的比例 */
export function monteCarloRectProb(
  n: number,
  raw: Partial<BivariateNormalParams>,
  rect: RectRegion,
  seedOrRng: number | Rng = Math.random,
): MonteCarloResult {
  const count = clamp(Math.round(safe(n, 0)), 0, 200_000);
  const seed = typeof seedOrRng === "number" ? seedOrRng >>> 0 : 0;
  const rng = typeof seedOrRng === "number" ? createSeededRng(seed) : seedOrRng;
  const samples = sampleBivariateNormal(count, raw, rng);
  let hits = 0;
  for (const pt of samples) {
    if (inRect(pt, rect.a, rect.b, rect.c, rect.d)) {
      hits += 1;
    }
  }
  return {
    n: count,
    hits,
    rate: count > 0 ? hits / count : 0,
    seed,
  };
}

export function monteCarloDiskProb(
  n: number,
  raw: Partial<BivariateNormalParams>,
  disk: DiskRegion,
  seedOrRng: number | Rng = Math.random,
): MonteCarloResult {
  const count = clamp(Math.round(safe(n, 0)), 0, 200_000);
  const seed = typeof seedOrRng === "number" ? seedOrRng >>> 0 : 0;
  const rng = typeof seedOrRng === "number" ? createSeededRng(seed) : seedOrRng;
  const samples = sampleBivariateNormal(count, raw, rng);
  let hits = 0;
  for (const pt of samples) {
    if (inDisk(pt, disk.cx, disk.cy, disk.r)) {
      hits += 1;
    }
  }
  return {
    n: count,
    hits,
    rate: count > 0 ? hits / count : 0,
    seed,
  };
}
