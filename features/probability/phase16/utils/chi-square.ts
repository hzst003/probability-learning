/**
 * 第 84 课：列联表的卡方独立性检验。
 *
 *   Eᵢⱼ = (第 i 行总数 × 第 j 列总数) / N
 *   χ² = Σ (Oᵢⱼ − Eᵢⱼ)² / Eᵢⱼ，df = (r − 1)(c − 1)
 *
 * 期望频数条件（Cochran 规则）：所有 E ≥ 1，且 E < 5 的格子不超过 20%。
 * 条件不满足时：2×2 表给出 Fisher 精确检验（超几何分布，精确计算）；
 * 更大的表给出固定边际的蒙特卡洛置换检验（模拟结果），并建议合并有实际意义的类别。
 */
import { createRng, type Rng } from "../../phase14/utils/random";
import { chiSquareCritical, chiSquareUpperTail, lnGamma } from "./statistical-distributions";

export interface ChiSquareResult {
  ok: true;
  rows: number;
  cols: number;
  observed: number[][];
  rowTotals: number[];
  colTotals: number[];
  N: number;
  expected: number[][];
  contributions: number[][];
  /** 调整标准化残差 (O − E) / √(E(1 − rᵢ/N)(1 − cⱼ/N)) */
  adjustedResiduals: number[][];
  chi2: number;
  df: number;
  p: number;
  critical: number;
  reject: boolean;
  cramersV: number;
  minExpected: number;
  smallCells: number;
  smallShare: number;
  /** 期望频数条件是否满足 */
  conditionOk: boolean;
  conditionMessage: string;
}

export interface ChiSquareError {
  ok: false;
  message: string;
}

export function validateTable(table: readonly (readonly number[])[]): string | null {
  const r = table.length;
  if (r < 2) return "列联表至少需要 2 行（2 种缺陷类型）。";
  const c = table[0]?.length ?? 0;
  if (c < 2) return "列联表至少需要 2 列（2 条生产线）。";
  if (table.some((row) => row.length !== c)) return "每一行的列数必须相同。";
  for (const row of table) {
    for (const v of row) {
      if (!Number.isFinite(v)) return "存在空白或非数字的单元格，请填写非负整数。";
      if (v < 0) return "频数不能为负数。";
      if (!Number.isInteger(v)) return "频数必须是整数（卡方检验针对计数数据）。";
    }
  }
  const N = table.reduce((s, row) => s + row.reduce((a, b) => a + b, 0), 0);
  if (N === 0) return "总样本数量为 0，无法检验。";
  const zeroRow = table.findIndex((row) => row.reduce((a, b) => a + b, 0) === 0);
  if (zeroRow >= 0) return `第 ${zeroRow + 1} 行（该缺陷类型）总数为 0，期望频数为 0，无法计算。请删除该行或填入数据。`;
  for (let j = 0; j < c; j += 1) {
    if (table.every((row) => row[j] === 0)) return `第 ${j + 1} 列（该生产线）总数为 0，期望频数为 0，无法计算。请删除该列或填入数据。`;
  }
  return null;
}

export function chiSquareIndependence(table: readonly (readonly number[])[], alpha = 0.05): ChiSquareResult | ChiSquareError {
  const message = validateTable(table);
  if (message) return { ok: false, message };
  if (!(alpha > 0 && alpha < 1)) return { ok: false, message: "显著性水平 α 必须在 0 与 1 之间。" };
  const r = table.length;
  const c = table[0].length;
  const observed = table.map((row) => [...row]);
  const rowTotals = observed.map((row) => row.reduce((a, b) => a + b, 0));
  const colTotals = Array.from({ length: c }, (_, j) => observed.reduce((s, row) => s + row[j], 0));
  const N = rowTotals.reduce((a, b) => a + b, 0);
  const expected = rowTotals.map((ri) => colTotals.map((cj) => (ri * cj) / N));
  const contributions = observed.map((row, i) => row.map((o, j) => (o - expected[i][j]) ** 2 / expected[i][j]));
  const adjustedResiduals = observed.map((row, i) =>
    row.map((o, j) => (o - expected[i][j]) / Math.sqrt(expected[i][j] * (1 - rowTotals[i] / N) * (1 - colTotals[j] / N))),
  );
  const chi2 = contributions.flat().reduce((a, b) => a + b, 0);
  const df = (r - 1) * (c - 1);
  const p = chiSquareUpperTail(chi2, df);
  const flatE = expected.flat();
  const minExpected = Math.min(...flatE);
  const smallCells = flatE.filter((e) => e < 5).length;
  const smallShare = smallCells / flatE.length;
  const conditionOk = minExpected >= 1 && smallShare <= 0.2;
  let conditionMessage: string;
  if (conditionOk) {
    conditionMessage =
      smallCells === 0
        ? `所有期望频数都 ≥ 5（最小 ${Math.round(minExpected * 100) / 100}），卡方近似可靠。`
        : `有 ${smallCells} 个格子期望频数 < 5（占 ${Math.round(smallShare * 100)}%，不超过 20%），且最小期望频数 ≥ 1，卡方近似基本可用。`;
  } else {
    conditionMessage = `期望频数条件不满足：最小期望频数 = ${Math.round(minExpected * 100) / 100}，有 ${smallCells} 个格子（${Math.round(smallShare * 100)}%）期望频数 < 5。卡方分布近似可能不可靠，不应直接依据下面的卡方 P 值下结论。`;
  }
  return {
    ok: true,
    rows: r,
    cols: c,
    observed,
    rowTotals,
    colTotals,
    N,
    expected,
    contributions,
    adjustedResiduals,
    chi2,
    df,
    p,
    critical: chiSquareCritical(alpha, df),
    reject: p <= alpha,
    cramersV: Math.sqrt(chi2 / (N * Math.min(r - 1, c - 1))),
    minExpected,
    smallCells,
    smallShare,
    conditionOk,
    conditionMessage,
  };
}

/* ------------------------------------------------------------------ */
/* Fisher 精确检验（2×2）                                               */
/* ------------------------------------------------------------------ */

function lnChoose(n: number, k: number): number {
  return lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);
}

/**
 * 2×2 表 [[a, b], [c, d]] 的 Fisher 精确检验（双侧）。
 * 固定边际时 a 服从超几何分布；P 值 = 所有概率 ≤ 观测表概率的表的概率之和。
 */
export function fisherExact2x2(table: readonly (readonly number[])[]): number {
  const [[a, b], [c, d]] = table;
  const r1 = a + b;
  const r2 = c + d;
  const c1 = a + c;
  const N = r1 + r2;
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);
  const lnDen = lnChoose(N, c1);
  const prob = (x: number) => Math.exp(lnChoose(r1, x) + lnChoose(r2, c1 - x) - lnDen);
  const pObs = prob(a);
  let p = 0;
  for (let x = lo; x <= hi; x += 1) {
    const px = prob(x);
    if (px <= pObs * (1 + 1e-7)) p += px;
  }
  return Math.min(1, p);
}

/* ------------------------------------------------------------------ */
/* 蒙特卡洛置换检验（r×c，固定行列边际）                                  */
/* ------------------------------------------------------------------ */

function chiStat(observed: number[][], expected: number[][]): number {
  let s = 0;
  for (let i = 0; i < observed.length; i += 1) {
    for (let j = 0; j < observed[i].length; j += 1) s += (observed[i][j] - expected[i][j]) ** 2 / expected[i][j];
  }
  return s;
}

export interface MonteCarloResult {
  reps: number;
  /** (超过次数 + 1) / (reps + 1) */
  p: number;
  exceed: number;
}

/**
 * 在“生产线与缺陷类型独立”的原假设下随机打乱列标签（保持行、列总数不变），
 * 统计模拟卡方值 ≥ 观测卡方值的比例。这是模拟结果，存在随机误差。
 */
export function monteCarloChiSquare(res: ChiSquareResult, reps: number, rng: Rng = createRng(84001)): MonteCarloResult {
  const rowLabels: number[] = [];
  const colLabels: number[] = [];
  res.observed.forEach((row, i) =>
    row.forEach((o, j) => {
      for (let t = 0; t < o; t += 1) {
        rowLabels.push(i);
        colLabels.push(j);
      }
    }),
  );
  const n = rowLabels.length;
  const shuffled = [...colLabels];
  let exceed = 0;
  const target = res.chi2 * (1 - 1e-9);
  for (let rep = 0; rep < reps; rep += 1) {
    for (let i = n - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }
    const table = res.observed.map((row) => row.map(() => 0));
    for (let t = 0; t < n; t += 1) table[rowLabels[t]][shuffled[t]] += 1;
    if (chiStat(table, res.expected) >= target) exceed += 1;
  }
  return { reps, p: (exceed + 1) / (reps + 1), exceed };
}

/** 按给定总数与“真实”比例生成模拟列联表（用于演示） */
export function simulateTable(rowsProb: number[][], colTotals: number[], rng: Rng): number[][] {
  const r = rowsProb.length;
  const table = Array.from({ length: r }, () => colTotals.map(() => 0));
  colTotals.forEach((total, j) => {
    const probs = rowsProb.map((row) => row[j]);
    const sum = probs.reduce((a, b) => a + b, 0);
    for (let t = 0; t < total; t += 1) {
      let u = rng() * sum;
      let i = 0;
      while (i < r - 1 && u >= probs[i]) {
        u -= probs[i];
        i += 1;
      }
      table[i][j] += 1;
    }
  });
  return table;
}
