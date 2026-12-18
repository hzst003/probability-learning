/**
 * 第 85 课：皮尔逊相关系数、最小二乘直线与相关性显著性检验。
 *
 *   r = Sxy / √(Sxx · Syy)
 *   t = r √(n − 2) / √(1 − r²)，df = n − 2（H₀: ρ = 0，双侧）
 *   b = Sxy / Sxx，a = ȳ − b x̄
 *   ρ 的近似置信区间：Fisher z 变换 z = artanh r，SE = 1/√(n − 3)
 */
import { directionalPValue, normalQuantile, tQuantile } from "./statistical-distributions";

export interface CorrelationResult {
  ok: true;
  n: number;
  meanX: number;
  meanY: number;
  sxx: number;
  syy: number;
  sxy: number;
  r: number;
  r2: number;
  slope: number;
  intercept: number;
  residuals: number[];
  fitted: number[];
  /** 显著性检验（n ≥ 3 时） */
  test: {
    df: number;
    t: number;
    p: number;
    critical: number;
    reject: boolean;
  } | null;
  /** 95% 置信区间（n ≥ 4 时） */
  ci: [number, number] | null;
  direction: "正相关" | "负相关" | "无明显线性相关";
  strength: string;
}

export interface CorrelationError {
  ok: false;
  message: string;
}

export function strengthLabel(r: number): string {
  const a = Math.abs(r);
  if (a >= 0.8) return "很强";
  if (a >= 0.6) return "较强";
  if (a >= 0.4) return "中等";
  if (a >= 0.2) return "较弱";
  return "很弱（几乎无线性关系）";
}

export function pearson(xs: readonly number[], ys: readonly number[], alpha = 0.05): CorrelationResult | CorrelationError {
  if (xs.length !== ys.length) return { ok: false, message: "广告投入与销售额的数据个数必须相同（每个月一对数据）。" };
  const n = xs.length;
  if (n === 0) return { ok: false, message: "还没有数据，请添加数据点。" };
  if (n < 2) return { ok: false, message: "至少需要 2 个数据点才能计算相关系数，检验至少需要 3 个。" };
  if (![...xs, ...ys].every(Number.isFinite)) return { ok: false, message: "数据中含有非法数值，请检查输入。" };
  if (!(alpha > 0 && alpha < 1)) return { ok: false, message: "显著性水平 α 必须在 0 与 1 之间。" };
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i += 1) {
    sx += xs[i];
    sy += ys[i];
  }
  const meanX = sx / n;
  const meanY = sy / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const scale = Math.max(1, Math.abs(meanX), Math.abs(meanY)) ** 2 * 1e-24 * n;
  if (sxx <= scale) return { ok: false, message: "所有广告投入都相同（x 的方差为 0），无法衡量 x 变化时 y 如何变化，相关系数没有定义。" };
  if (syy <= scale) return { ok: false, message: "所有销售额都相同（y 的方差为 0），相关系数没有定义。" };
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const fitted = xs.map((x) => intercept + slope * x);
  const residuals = ys.map((y, i) => y - fitted[i]);

  let test: CorrelationResult["test"] = null;
  if (n >= 3) {
    const df = n - 2;
    const t = Math.abs(r) === 1 ? Math.sign(r) * Infinity : (r * Math.sqrt(df)) / Math.sqrt(1 - r * r);
    const p = Number.isFinite(t) ? directionalPValue(t, "two", df) : 0;
    test = { df, t, p, critical: tQuantile(1 - alpha / 2, df), reject: p <= alpha };
  }
  let ci: [number, number] | null = null;
  if (n >= 4 && Math.abs(r) < 1) {
    const z = Math.atanh(r);
    const h = normalQuantile(0.975) / Math.sqrt(n - 3);
    ci = [Math.tanh(z - h), Math.tanh(z + h)];
  }
  const direction = Math.abs(r) < 0.2 ? "无明显线性相关" : r > 0 ? "正相关" : "负相关";
  return {
    ok: true,
    n,
    meanX,
    meanY,
    sxx,
    syy,
    sxy,
    r,
    r2: r * r,
    slope,
    intercept,
    residuals,
    fitted,
    test,
    ci,
    direction,
    strength: strengthLabel(r),
  };
}
