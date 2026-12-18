/**
 * 第 56—60 课：二维连续型（联合正态）纯函数工具。
 * 无 React；对非有限输入做安全回退，避免 NaN 进入图表。
 */
import { clamp, createSeededRng, safe, type Rng } from "../../phase06/utils/continuous";
import { normalPdf, sampleStandardNormal } from "../../phase07/utils/normal";

export interface BivariateNormalParams {
  muX: number;
  muY: number;
  sigmaX: number;
  sigmaY: number;
  /** 相关系数，限制在 (-1, 1) */
  rho: number;
}

export interface Point2D {
  x: number;
  y: number;
}

/** 生产质量默认参数：长度 X(mm)、宽度 Y(mm) */
export const DEFAULT_PRODUCT_PARAMS: BivariateNormalParams = {
  muX: 100,
  muY: 50,
  sigmaX: 0.4,
  sigmaY: 0.3,
  rho: 0.4,
};

/** 合格矩形区域（mm） */
export const DEFAULT_PASS_RECT = {
  a: 99.5,
  b: 100.5,
  c: 49.5,
  d: 50.5,
} as const;

export const EXAMPLE_PRODUCTS: Point2D[] = [
  { x: 100.2, y: 50.1 },
  { x: 99.8, y: 49.9 },
  { x: 100.5, y: 50.3 },
  { x: 99.9, y: 50.2 },
];

const MIN_SIGMA = 1e-6;
const MAX_SIGMA = 1e6;
const RHO_EPS = 1e-9;

export function clampRho(rho: number): number {
  return clamp(safe(rho), -1 + RHO_EPS, 1 - RHO_EPS);
}

export function sanitizeSigma(sigma: number): number {
  return clamp(safe(sigma, 1), MIN_SIGMA, MAX_SIGMA);
}

export function sanitizeParams(raw: Partial<BivariateNormalParams> | null | undefined): BivariateNormalParams {
  const base = DEFAULT_PRODUCT_PARAMS;
  return {
    muX: safe(raw?.muX ?? base.muX, base.muX),
    muY: safe(raw?.muY ?? base.muY, base.muY),
    sigmaX: sanitizeSigma(raw?.sigmaX ?? base.sigmaX),
    sigmaY: sanitizeSigma(raw?.sigmaY ?? base.sigmaY),
    rho: clampRho(raw?.rho ?? base.rho),
  };
}

/** 二维正态联合密度 f(x,y) */
export function bivariateNormalPdf(x: number, y: number, raw: Partial<BivariateNormalParams>): number {
  const p = sanitizeParams(raw);
  const xx = safe(x);
  const yy = safe(y);
  const zx = (xx - p.muX) / p.sigmaX;
  const zy = (yy - p.muY) / p.sigmaY;
  const oneMinusRho2 = 1 - p.rho * p.rho;
  if (oneMinusRho2 <= 0) {
    return 0;
  }
  const q = (zx * zx - 2 * p.rho * zx * zy + zy * zy) / oneMinusRho2;
  const denom = 2 * Math.PI * p.sigmaX * p.sigmaY * Math.sqrt(oneMinusRho2);
  if (!(denom > 0)) {
    return 0;
  }
  return Math.exp(-0.5 * q) / denom;
}

/** 边缘密度：联合正态的边缘是一元正态 */
export function marginalPdfX(x: number, raw: Partial<BivariateNormalParams>): number {
  const p = sanitizeParams(raw);
  return normalPdf(x, p.muX, p.sigmaX);
}

export function marginalPdfY(y: number, raw: Partial<BivariateNormalParams>): number {
  const p = sanitizeParams(raw);
  return normalPdf(y, p.muY, p.sigmaY);
}

/** 条件正态：X=x 时 Y | X=x ~ N(μY+ρ σY/σX (x−μX), σY²(1−ρ²)) */
export function conditionalMeanY(x: number, raw: Partial<BivariateNormalParams>): number {
  const p = sanitizeParams(raw);
  return p.muY + (p.rho * p.sigmaY * (safe(x) - p.muX)) / p.sigmaX;
}

export function conditionalSigmaY(raw: Partial<BivariateNormalParams>): number {
  const p = sanitizeParams(raw);
  return p.sigmaY * Math.sqrt(Math.max(0, 1 - p.rho * p.rho));
}

/**
 * 用条件正态法采样：Z1,Z2 i.i.d. N(0,1)
 * X = μX + σX Z1
 * Y = μY + σY (ρ Z1 + √(1−ρ²) Z2)
 */
export function sampleBivariateNormal(n: number, raw: Partial<BivariateNormalParams>, rng: Rng = Math.random): Point2D[] {
  const p = sanitizeParams(raw);
  const count = clamp(Math.round(safe(n, 0)), 0, 100_000);
  const k = Math.sqrt(Math.max(0, 1 - p.rho * p.rho));
  const out: Point2D[] = [];
  for (let i = 0; i < count; i += 1) {
    const z1 = sampleStandardNormal(rng);
    const z2 = sampleStandardNormal(rng);
    out.push({
      x: p.muX + p.sigmaX * z1,
      y: p.muY + p.sigmaY * (p.rho * z1 + k * z2),
    });
  }
  return out;
}

export function sampleBivariateNormalSeeded(
  n: number,
  raw: Partial<BivariateNormalParams>,
  seed: number,
): Point2D[] {
  return sampleBivariateNormal(n, raw, createSeededRng(seed >>> 0));
}

/** 热力图网格：返回密度矩阵与轴坐标 */
export function densityGrid(
  raw: Partial<BivariateNormalParams>,
  options?: {
    xMin?: number;
    xMax?: number;
    yMin?: number;
    yMax?: number;
    nx?: number;
    ny?: number;
    kSigma?: number;
  },
): { xs: number[]; ys: number[]; z: number[][]; zMax: number } {
  const p = sanitizeParams(raw);
  const k = options?.kSigma ?? 3.5;
  const xMin = options?.xMin ?? p.muX - k * p.sigmaX;
  const xMax = options?.xMax ?? p.muX + k * p.sigmaX;
  const yMin = options?.yMin ?? p.muY - k * p.sigmaY;
  const yMax = options?.yMax ?? p.muY + k * p.sigmaY;
  const nx = clamp(Math.round(options?.nx ?? 40), 4, 120);
  const ny = clamp(Math.round(options?.ny ?? 40), 4, 120);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= nx; i += 1) {
    xs.push(xMin + ((xMax - xMin) * i) / nx);
  }
  for (let j = 0; j <= ny; j += 1) {
    ys.push(yMin + ((yMax - yMin) * j) / ny);
  }
  const z: number[][] = [];
  let zMax = 0;
  for (let j = 0; j <= ny; j += 1) {
    const row: number[] = [];
    for (let i = 0; i <= nx; i += 1) {
      const v = bivariateNormalPdf(xs[i], ys[j], p);
      row.push(v);
      if (v > zMax) {
        zMax = v;
      }
    }
    z.push(row);
  }
  return { xs, ys, z, zMax };
}

/** 理论协方差与相关系数 */
export function theoreticalCov(raw: Partial<BivariateNormalParams>): number {
  const p = sanitizeParams(raw);
  return p.rho * p.sigmaX * p.sigmaY;
}

export function theoreticalCorr(raw: Partial<BivariateNormalParams>): number {
  return sanitizeParams(raw).rho;
}

/** 判断点是否在轴对齐矩形内（闭区间） */
export function inRect(point: Point2D, a: number, b: number, c: number, d: number): boolean {
  const loX = Math.min(a, b);
  const hiX = Math.max(a, b);
  const loY = Math.min(c, d);
  const hiY = Math.max(c, d);
  return point.x >= loX && point.x <= hiX && point.y >= loY && point.y <= hiY;
}

export function inDisk(point: Point2D, cx: number, cy: number, r: number): boolean {
  const rr = Math.max(0, safe(r));
  const dx = point.x - safe(cx);
  const dy = point.y - safe(cy);
  return dx * dx + dy * dy <= rr * rr;
}

/** 格式化：用于界面显示 */
export function fmtNum(value: number, digits = 4): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  const rounded = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value;
  return rounded.toFixed(digits);
}

export function fmtPct(value: number, digits = 2): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return `${(value * 100).toFixed(digits)}%`;
}
