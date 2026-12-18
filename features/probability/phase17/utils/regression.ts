/**
 * 第 86—90 课共用的回归计算（全部在浏览器本地完成）。
 *
 * - 一元回归：b₁ = Sxy / Sxx，b₀ = ȳ − b₁x̄。
 * - 多元回归：对设计矩阵逐列做 Householder QR。某一列在前面各列张成的空间之外的
 *   剩余长度 ≤ 1e-9 × 原长度时，视为与前面的列线性相关（XᵀX 不可逆），这一列被剔除，
 *   系数记为 null。剩下的满秩部分解 Rβ = Qᵀy，从不显式计算 (XᵀX)⁻¹。
 * - 推断：σ̂² = SSE / (n − rank)，Cov(β̂) = σ̂² R⁻¹R⁻ᵀ；t 检验、置信区间、整体 F 检验。
 * - 诊断：杠杆值 hᵢ、标准化残差、Cook 距离、Durbin–Watson、Breusch–Pagan（Koenker 版）。
 */
import { chiSquareUpperTail, fUpperTail, normalQuantile, tQuantile, tUpperTail } from "../../phase16/utils/statistical-distributions";

export interface RegressionError {
  ok: false;
  message: string;
}

/* ------------------------------------------------------------------ */
/* 一元线性回归                                                          */
/* ------------------------------------------------------------------ */

export interface SimpleFit {
  ok: true;
  n: number;
  meanX: number;
  meanY: number;
  sxx: number;
  syy: number;
  sxy: number;
  slope: number;
  intercept: number;
  fitted: number[];
  residuals: number[];
  sse: number;
  ssr: number;
  sst: number;
  r2: number;
  r: number;
  /** 残差标准误 s = √(SSE / (n − 2))，n ≤ 2 时为 NaN */
  s: number;
  xMin: number;
  xMax: number;
}

export function simpleRegression(xs: readonly number[], ys: readonly number[]): SimpleFit | RegressionError {
  if (xs.length !== ys.length) return { ok: false, message: "x 与 y 的数据个数必须相同。" };
  const n = xs.length;
  if (n < 2) return { ok: false, message: "至少需要 2 个数据点才能确定一条直线。" };
  if (![...xs, ...ys].every(Number.isFinite)) return { ok: false, message: "数据中含有非法数值，请检查输入。" };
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
  if (sxx <= Math.max(1, meanX * meanX) * 1e-20 * n) {
    return { ok: false, message: "所有 x 都相同（Sxx = 0），无法确定斜率：x 不变时看不出 y 如何随 x 变化。" };
  }
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const fitted = xs.map((x) => intercept + slope * x);
  const residuals = ys.map((y, i) => y - fitted[i]);
  const sse = residuals.reduce((acc, e) => acc + e * e, 0);
  const ssr = fitted.reduce((acc, f) => acc + (f - meanY) ** 2, 0);
  const r2 = syy > 0 ? Math.max(0, Math.min(1, 1 - sse / syy)) : 1;
  const r = syy > 0 ? Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))) : 0;
  return {
    ok: true,
    n,
    meanX,
    meanY,
    sxx,
    syy,
    sxy,
    slope,
    intercept,
    fitted,
    residuals,
    sse,
    ssr,
    sst: syy,
    r2,
    r,
    s: n > 2 ? Math.sqrt(sse / (n - 2)) : Number.NaN,
    xMin: Math.min(...xs),
    xMax: Math.max(...xs),
  };
}

/** 任意一条直线 ŷ = b₀ + b₁x 的残差平方和 */
export function sseForLine(xs: readonly number[], ys: readonly number[], b0: number, b1: number): number {
  let s = 0;
  for (let i = 0; i < xs.length; i += 1) s += (ys[i] - b0 - b1 * xs[i]) ** 2;
  return s;
}

export interface SimplePrediction {
  x: number;
  yHat: number;
  /** 均值的置信区间（平均产量落在哪里） */
  ci: [number, number] | null;
  /** 单次观测的预测区间（某一次实际产量落在哪里） */
  pi: [number, number] | null;
  tCrit: number;
  extrapolation: boolean;
  /** 超出观测范围的距离（以观测范围长度为单位） */
  distance: number;
}

export function predictSimple(fit: SimpleFit, x: number, level = 0.95): SimplePrediction {
  const yHat = fit.intercept + fit.slope * x;
  const extrapolation = x < fit.xMin || x > fit.xMax;
  const span = fit.xMax - fit.xMin || 1;
  const distance = x < fit.xMin ? (fit.xMin - x) / span : x > fit.xMax ? (x - fit.xMax) / span : 0;
  if (fit.n <= 2 || !Number.isFinite(fit.s)) return { x, yHat, ci: null, pi: null, tCrit: Number.NaN, extrapolation, distance };
  const tCrit = tQuantile(1 - (1 - level) / 2, fit.n - 2);
  const base = 1 / fit.n + (x - fit.meanX) ** 2 / fit.sxx;
  const hm = tCrit * fit.s * Math.sqrt(base);
  const hp = tCrit * fit.s * Math.sqrt(1 + base);
  return { x, yHat, ci: [yHat - hm, yHat + hm], pi: [yHat - hp, yHat + hp], tCrit, extrapolation, distance };
}

/* ------------------------------------------------------------------ */
/* 多元线性回归：逐列秩检测的 Householder QR                                */
/* ------------------------------------------------------------------ */

export interface CoefRow {
  name: string;
  /** 被判定为线性相关而剔除的列为 null */
  estimate: number | null;
  se: number;
  t: number;
  p: number;
  ci: [number, number];
}

export interface OlsResult {
  ok: true;
  n: number;
  /** 设计矩阵总列数（含截距） */
  columns: number;
  rank: number;
  names: string[];
  coef: CoefRow[];
  /** 与前面的列完全线性相关、被剔除的列名 */
  dropped: string[];
  fitted: number[];
  residuals: number[];
  sse: number;
  ssr: number;
  sst: number;
  r2: number;
  adjR2: number;
  /** √(SSE / n) */
  rmse: number;
  mae: number;
  /** 残差标准误 σ̂ = √(SSE / (n − rank)) */
  sigma: number;
  dfResid: number;
  fStat: number;
  fP: number;
  /** 杠杆值 hᵢ */
  leverage: number[];
  /** R⁻¹（只含保留列，上三角），用于预测区间 */
  rInv: number[][];
  kept: number[];
  tCrit: number;
}

const COLLINEAR_TOL = 1e-9;

function norm(v: readonly number[], from = 0): number {
  let s = 0;
  for (let i = from; i < v.length; i += 1) s += v[i] * v[i];
  return Math.sqrt(s);
}

/**
 * 普通最小二乘。predictors 为每个自变量一列（不含截距，函数自动加截距列）。
 */
export function ols(
  predictors: readonly (readonly number[])[],
  y: readonly number[],
  names: readonly string[],
  alpha = 0.05,
): OlsResult | RegressionError {
  const n = y.length;
  if (predictors.some((col) => col.length !== n)) return { ok: false, message: "每个变量的数据个数必须相同。" };
  if (!y.every(Number.isFinite) || !predictors.every((col) => col.every(Number.isFinite))) {
    return { ok: false, message: "数据中含有空白或非法数值，请检查输入。" };
  }
  const cols = [Array.from({ length: n }, () => 1), ...predictors.map((c) => [...c])];
  const allNames = ["截距", ...names];
  const m = cols.length;
  if (n < 2) return { ok: false, message: "样本太少，至少需要 2 组数据。" };

  const vs: number[][] = [];
  const rCols: number[][] = [];
  const kept: number[] = [];
  for (let j = 0; j < m; j += 1) {
    const c = [...cols[j]];
    const original = norm(c);
    for (const v of vs) {
      let dot = 0;
      let vv = 0;
      for (let i = 0; i < n; i += 1) {
        dot += v[i] * c[i];
        vv += v[i] * v[i];
      }
      const f = (2 * dot) / vv;
      for (let i = 0; i < n; i += 1) c[i] -= f * v[i];
    }
    const k = kept.length;
    if (k >= n) continue;
    const rest = norm(c, k);
    if (original === 0 || rest <= COLLINEAR_TOL * original) continue;
    const a = c[k] > 0 ? -rest : rest;
    const v = new Array<number>(n).fill(0);
    for (let i = k; i < n; i += 1) v[i] = c[i];
    v[k] -= a;
    vs.push(v);
    const rc = c.slice(0, k);
    rc.push(a);
    rCols.push(rc);
    kept.push(j);
  }
  const rank = kept.length;
  if (!kept.includes(0)) return { ok: false, message: "无法拟合截距。" };
  if (n - rank < 1) {
    return { ok: false, message: `样本数量 n = ${n} 不大于待估参数个数 ${rank}：直线 / 平面可以穿过每一个点，无法估计误差。请增加数据。` };
  }

  // Qᵀy
  const qty = [...y];
  for (const v of vs) {
    let dot = 0;
    let vv = 0;
    for (let i = 0; i < n; i += 1) {
      dot += v[i] * qty[i];
      vv += v[i] * v[i];
    }
    const f = (2 * dot) / vv;
    for (let i = 0; i < n; i += 1) qty[i] -= f * v[i];
  }
  // R（rank × rank 上三角），R[i][j] = rCols[j][i]
  const R = Array.from({ length: rank }, (_, i) => Array.from({ length: rank }, (_, j) => (i <= j ? rCols[j][i] : 0)));
  const beta = new Array<number>(rank).fill(0);
  for (let i = rank - 1; i >= 0; i -= 1) {
    let s = qty[i];
    for (let j = i + 1; j < rank; j += 1) s -= R[i][j] * beta[j];
    beta[i] = s / R[i][i];
  }
  // R⁻¹
  const rInv = Array.from({ length: rank }, () => new Array<number>(rank).fill(0));
  for (let j = 0; j < rank; j += 1) {
    rInv[j][j] = 1 / R[j][j];
    for (let i = j - 1; i >= 0; i -= 1) {
      let s = 0;
      for (let k = i + 1; k <= j; k += 1) s += R[i][k] * rInv[k][j];
      rInv[i][j] = -s / R[i][i];
    }
  }

  const fitted = Array.from({ length: n }, (_, i) => kept.reduce((acc, col, k) => acc + cols[col][i] * beta[k], 0));
  const residuals = y.map((v, i) => v - fitted[i]);
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  const sse = residuals.reduce((a, e) => a + e * e, 0);
  const sst = y.reduce((a, v) => a + (v - meanY) ** 2, 0);
  const ssr = Math.max(0, sst - sse);
  const dfResid = n - rank;
  const sigma = Math.sqrt(sse / dfResid);
  const r2 = sst > 0 ? Math.max(0, Math.min(1, 1 - sse / sst)) : 1;
  const adjR2 = sst > 0 ? 1 - (sse / dfResid) / (sst / (n - 1)) : 1;
  const tCrit = tQuantile(1 - alpha / 2, dfResid);

  const coef: CoefRow[] = allNames.map((name, j) => {
    const k = kept.indexOf(j);
    if (k < 0) return { name, estimate: null, se: Number.NaN, t: Number.NaN, p: Number.NaN, ci: [Number.NaN, Number.NaN] };
    // Var(β̂ₖ) = σ² · Σⱼ (R⁻¹)ₖⱼ²
    let v = 0;
    for (let q = 0; q < rank; q += 1) v += rInv[k][q] ** 2;
    const se = sigma * Math.sqrt(v);
    const t = se > 0 ? beta[k] / se : Math.sign(beta[k]) * Infinity;
    const p = Number.isFinite(t) ? Math.min(1, 2 * tUpperTail(Math.abs(t), dfResid)) : 0;
    return { name, estimate: beta[k], se, t, p, ci: [beta[k] - tCrit * se, beta[k] + tCrit * se] };
  });

  const leverage = Array.from({ length: n }, (_, i) => {
    let h = 0;
    for (let q = 0; q < rank; q += 1) {
      let s = 0;
      for (let k = 0; k <= q; k += 1) s += cols[kept[k]][i] * rInv[k][q];
      h += s * s;
    }
    return h;
  });

  const dfModel = rank - 1;
  const fStat = dfModel > 0 ? ssr / dfModel / (sse / dfResid) : Number.NaN;
  const fP = dfModel > 0 ? (sse === 0 ? 0 : fUpperTail(fStat, dfModel, dfResid)) : Number.NaN;

  return {
    ok: true,
    n,
    columns: m,
    rank,
    names: allNames,
    coef,
    dropped: allNames.filter((_, j) => !kept.includes(j)),
    fitted,
    residuals,
    sse,
    ssr,
    sst,
    r2,
    adjR2,
    rmse: Math.sqrt(sse / n),
    mae: residuals.reduce((a, e) => a + Math.abs(e), 0) / n,
    sigma,
    dfResid,
    fStat,
    fP,
    leverage,
    rInv,
    kept,
    tCrit,
  };
}

/** 用模型预测：row 为各自变量取值（不含截距） */
export function predictOls(fit: OlsResult, row: readonly number[]): { yHat: number; ci: [number, number]; pi: [number, number] } {
  const full = [1, ...row];
  const x = fit.kept.map((j) => full[j]);
  const beta = fit.kept.map((j) => fit.coef[j].estimate ?? 0);
  const yHat = x.reduce((a, v, k) => a + v * beta[k], 0);
  // Var(x₀ᵀβ̂) = σ² ‖R⁻ᵀx₀‖²
  let q = 0;
  for (let c = 0; c < fit.rank; c += 1) {
    let s = 0;
    for (let k = 0; k <= c; k += 1) s += x[k] * fit.rInv[k][c];
    q += s * s;
  }
  const hm = fit.tCrit * fit.sigma * Math.sqrt(q);
  const hp = fit.tCrit * fit.sigma * Math.sqrt(1 + q);
  return { yHat, ci: [yHat - hm, yHat + hm], pi: [yHat - hp, yHat + hp] };
}

/** 方差膨胀因子：第 j 个自变量对其余自变量回归的 1 / (1 − R²) */
export function vifs(predictors: readonly (readonly number[])[]): number[] {
  return predictors.map((col, j) => {
    const others = predictors.filter((_, k) => k !== j);
    if (others.length === 0) return 1;
    const fit = ols(others, col, others.map((_, k) => `x${k}`));
    if (!fit.ok) return Number.NaN;
    return fit.r2 >= 1 - 1e-12 ? Infinity : 1 / (1 - fit.r2);
  });
}

/* ------------------------------------------------------------------ */
/* 残差诊断                                                             */
/* ------------------------------------------------------------------ */

export interface Diagnostics {
  standardized: number[];
  cooks: number[];
  /** Durbin–Watson 统计量（≈ 2 表示相邻残差不相关） */
  dw: number;
  /** Breusch–Pagan（Koenker）：e² 对自变量回归，LM = nR² */
  bp: { lm: number; df: number; p: number } | null;
  /** 正态 QQ 图：(理论分位数, 排序后的标准化残差) */
  qq: { theoretical: number; sample: number }[];
  /** QQ 图上两组数的相关系数（越接近 1 越像正态） */
  qqCorrelation: number;
  outliers: number[];
  influential: number[];
}

export function diagnose(fit: OlsResult, predictors: readonly (readonly number[])[]): Diagnostics {
  const { n, residuals, leverage, sigma, rank } = fit;
  const standardized = residuals.map((e, i) => (sigma > 0 && leverage[i] < 1 ? e / (sigma * Math.sqrt(1 - leverage[i])) : 0));
  const cooks = standardized.map((r, i) => (leverage[i] < 1 ? (r * r * leverage[i]) / (rank * (1 - leverage[i])) : 0));
  let num = 0;
  for (let i = 1; i < n; i += 1) num += (residuals[i] - residuals[i - 1]) ** 2;
  const dw = fit.sse > 0 ? num / fit.sse : Number.NaN;

  let bp: Diagnostics["bp"] = null;
  const e2 = residuals.map((e) => e * e);
  if (fit.sse > 0 && predictors.length > 0) {
    const aux = ols(predictors, e2, predictors.map((_, k) => `x${k}`));
    if (aux.ok && aux.rank > 1) {
      const lm = n * aux.r2;
      const df = aux.rank - 1;
      bp = { lm, df, p: chiSquareUpperTail(lm, df) };
    }
  }

  const sorted = [...standardized].sort((a, b) => a - b);
  const qq = sorted.map((s, i) => ({ theoretical: normalQuantile((i + 1 - 0.375) / (n + 0.25)), sample: s }));
  const qqCorrelation = correlation(
    qq.map((p) => p.theoretical),
    qq.map((p) => p.sample),
  );
  const outliers = standardized.flatMap((r, i) => (Math.abs(r) > 2 ? [i] : []));
  const influential = cooks.flatMap((d, i) => (d > 4 / n ? [i] : []));
  return { standardized, cooks, dw, bp, qq, qqCorrelation, outliers, influential };
}

/**
 * 正态概率图相关系数的 5% 临界值（Filliben 1975 表，中间线性插值）。
 * QQ 图相关系数低于它时，残差明显偏离正态。
 */
const FILLIBEN: [number, number][] = [
  [3, 0.879],
  [4, 0.868],
  [5, 0.879],
  [6, 0.888],
  [7, 0.898],
  [8, 0.906],
  [9, 0.914],
  [10, 0.918],
  [15, 0.938],
  [20, 0.95],
  [25, 0.958],
  [30, 0.96],
  [40, 0.972],
  [50, 0.977],
  [60, 0.98],
  [75, 0.983],
  [100, 0.987],
];

export function qqCriticalCorrelation(n: number): number {
  if (n <= FILLIBEN[0][0]) return FILLIBEN[0][1];
  for (let i = 1; i < FILLIBEN.length; i += 1) {
    const [n1, c1] = FILLIBEN[i];
    if (n <= n1) {
      const [n0, c0] = FILLIBEN[i - 1];
      return c0 + ((c1 - c0) * (n - n0)) / (n1 - n0);
    }
  }
  return FILLIBEN[FILLIBEN.length - 1][1];
}

export function correlation(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  if (n < 2) return Number.NaN;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i += 1) {
    sab += (a[i] - ma) * (b[i] - mb);
    saa += (a[i] - ma) ** 2;
    sbb += (b[i] - mb) ** 2;
  }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : Number.NaN;
}

/** 多项式回归的自变量列：先中心化再取幂，减轻数值上的共线性 */
export function polynomialColumns(xs: readonly number[], degree: number): number[][] {
  const mean = xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
  return Array.from({ length: degree }, (_, d) => xs.map((x) => (x - mean) ** (d + 1)));
}

export function polynomialRow(x: number, xs: readonly number[], degree: number): number[] {
  const mean = xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
  return Array.from({ length: degree }, (_, d) => (x - mean) ** (d + 1));
}

/** 回归方程文本：ŷ = 91.93 + 12.74x */
export function equationText(intercept: number, terms: { coef: number; name: string }[], digits = 3): string {
  const f = (v: number) => (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits);
  let s = `ŷ = ${f(intercept)}`;
  for (const t of terms) s += ` ${t.coef < 0 ? "−" : "+"} ${f(Math.abs(t.coef))}${t.name}`;
  return s;
}
