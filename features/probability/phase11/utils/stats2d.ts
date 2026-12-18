/**
 * 二维样本数字特征：薄封装 phase09 moments，并补充均值线/中心点展示数据。
 */
import { clamp, safe } from "../../phase06/utils/continuous";
import {
  calculateCorrelation,
  calculateCovariance,
  calculateStd,
  generatePairs,
  pairStats,
  type PairParams,
} from "../../phase09/utils/moments";
import type { Point2D } from "./bivariate";
import { fmtNum } from "./bivariate";

export interface Sample2DStats {
  n: number;
  meanX: number;
  meanY: number;
  sdX: number | null;
  sdY: number | null;
  cov: number | null;
  corr: number | null;
  center: Point2D;
}

export function pointsToColumns(points: readonly Point2D[]): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of points) {
    if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
      xs.push(p.x);
      ys.push(p.y);
    }
  }
  return { xs, ys };
}

export function columnsToPoints(xs: readonly number[], ys: readonly number[]): Point2D[] {
  const n = Math.min(xs.length, ys.length);
  const out: Point2D[] = [];
  for (let i = 0; i < n; i += 1) {
    if (Number.isFinite(xs[i]) && Number.isFinite(ys[i])) {
      out.push({ x: xs[i], y: ys[i] });
    }
  }
  return out;
}

export function computeSample2DStats(points: readonly Point2D[]): Sample2DStats {
  const { xs, ys } = pointsToColumns(points);
  const stats = pairStats(xs, ys);
  const sdX = calculateStd(xs, "population");
  const sdY = calculateStd(ys, "population");
  const cov = calculateCovariance(xs, ys, "population");
  const corr = calculateCorrelation(xs, ys);
  return {
    n: stats.n,
    meanX: stats.meanX,
    meanY: stats.meanY,
    sdX,
    sdY,
    cov,
    corr,
    center: { x: stats.meanX, y: stats.meanY },
  };
}

export type CorrelationPreset = "positive" | "negative" | "nearZero";

export const CORR_PRESET_RHO: Record<CorrelationPreset, number> = {
  positive: 0.85,
  negative: -0.85,
  nearZero: 0,
};

/** 生成指定目标相关的长度/宽度样本（生成后再用真实样本重算 Cov/ρ） */
export function generateLengthWidthPairs(
  n: number,
  rho: number,
  seed: number,
  params?: Partial<PairParams>,
): Point2D[] {
  const count = clamp(Math.round(safe(n, 0)), 0, 5000);
  const raw = generatePairs(
    count,
    rho,
    {
      meanX: params?.meanX ?? 100,
      sdX: params?.sdX ?? 0.4,
      meanY: params?.meanY ?? 50,
      sdY: params?.sdY ?? 0.3,
      decimals: params?.decimals ?? 3,
    },
    seed,
  );
  return columnsToPoints(raw.xs, raw.ys);
}

/** 设备产量样本：独立 vs 共因相关 */
export function generateEquipmentYield(
  mode: "independent" | "sharedFactor",
  n: number,
  seed: number,
  rho = 0.7,
): Point2D[] {
  const count = clamp(Math.round(safe(n, 0)), 0, 5000);
  const target = mode === "independent" ? 0 : clamp(safe(rho), -0.99, 0.99);
  const raw = generatePairs(
    count,
    target,
    { meanX: 500, sdX: 40, meanY: 480, sdY: 35, decimals: 1, min: 0, max: 5000 },
    seed,
  );
  return columnsToPoints(raw.xs, raw.ys);
}

export function describeCorr(corr: number | null): { label: string; tone: "green" | "red" | "blue" | "orange" } {
  if (corr === null || !Number.isFinite(corr)) {
    return { label: "数据不足，无法计算相关系数", tone: "orange" };
  }
  if (Math.abs(corr) < 0.05) {
    return { label: "接近不相关（线性关系很弱）", tone: "blue" };
  }
  if (corr > 0) {
    return { label: "正相关：一个偏大时另一个也倾向于偏大", tone: "green" };
  }
  return { label: "负相关：一个偏大时另一个倾向于偏小", tone: "red" };
}

export function formatStatsLine(stats: Sample2DStats): string {
  return `n=${stats.n}，x̄=${fmtNum(stats.meanX, 3)}，ȳ=${fmtNum(stats.meanY, 3)}，Cov=${stats.cov === null ? "—" : fmtNum(stats.cov, 4)}，ρ=${stats.corr === null ? "—" : fmtNum(stats.corr, 3)}`;
}
