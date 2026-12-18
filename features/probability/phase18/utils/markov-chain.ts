/**
 * 第 92 课：有限状态马尔可夫链（网页跳转）。
 * 约定：行 = 当前状态，列 = 下一状态；分布向量为行向量，π_{n+1} = π_n P。
 */
import type { Rng } from "../../phase14/utils/random";
import { sampleIndex } from "./stochastic-process";

export const PAGE_LABELS = ["首页 A", "商品页 B", "购物车 C"] as const;
export const PAGE_SHORT = ["A", "B", "C"] as const;
export const PAGE_COLORS = ["#2563EB", "#16A34A", "#F59E0B"] as const;

export const DEFAULT_P: number[][] = [
  [0.2, 0.6, 0.2],
  [0.3, 0.3, 0.4],
  [0.5, 0.3, 0.2],
];

export const ROW_TOL = 1e-6;

export interface MatrixCheck {
  ok: boolean;
  rowSums: number[];
  rowOk: boolean[];
  errors: string[];
}

export function checkStochastic(P: number[][], labels: readonly string[] = PAGE_LABELS): MatrixCheck {
  const errors: string[] = [];
  const rowSums = P.map((row) => row.reduce((s, v) => s + (Number.isFinite(v) ? v : NaN), 0));
  const rowOk = P.map((row, i) => {
    const entriesOk = row.every((v) => Number.isFinite(v) && v >= 0 && v <= 1);
    if (!entriesOk) errors.push(`第 ${i + 1} 行（当前在${labels[i] ?? i}）存在小于 0、大于 1 或无效的概率`);
    const sumOk = Number.isFinite(rowSums[i]) && Math.abs(rowSums[i] - 1) <= ROW_TOL;
    if (entriesOk && !sumOk) errors.push(`第 ${i + 1} 行（当前在${labels[i] ?? i}）的和为 ${rowSums[i].toFixed(4)}，必须等于 1`);
    return entriesOk && sumOk;
  });
  return { ok: rowOk.every(Boolean), rowSums, rowOk, errors };
}

/** 每一行按比例缩放到和为 1（全 0 行改为停留在原状态） */
export function normalizeRows(P: number[][]): number[][] {
  return P.map((row, i) => {
    const clean = row.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
    const s = clean.reduce((a, b) => a + b, 0);
    if (s <= 0) return clean.map((_, j) => (j === i ? 1 : 0));
    return clean.map((v) => v / s);
  });
}

/** 行向量 × 矩阵 */
export function vecMat(pi: readonly number[], P: number[][]): number[] {
  return P[0].map((_, j) => pi.reduce((s, piI, i) => s + piI * P[i][j], 0));
}

export function matMul(A: number[][], B: number[][]): number[][] {
  return A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
}

/** π_0, π_1, …, π_n */
export function distributionSequence(pi0: readonly number[], P: number[][], n: number): number[][] {
  const seq = [pi0.slice()];
  for (let k = 0; k < n; k += 1) seq.push(vecMat(seq[k], P));
  return seq;
}

/** 解线性方程组 Ax = b（部分主元高斯消元）；奇异时返回 null */
export function solveLinear(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c += 1) {
    let piv = c;
    for (let r = c + 1; r < n; r += 1) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r += 1) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k += 1) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** 可达关系（含自身） */
function reachability(P: number[][]): boolean[][] {
  const n = P.length;
  const R = P.map((row, i) => row.map((v, j) => v > 0 || i === j));
  for (let k = 0; k < n; k += 1) for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) if (R[i][k] && R[k][j]) R[i][j] = true;
  return R;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export interface ChainStructure {
  /** 互通类（下标数组） */
  classes: number[][];
  /** 闭类：一旦进入就出不去 */
  closedClasses: number[][];
  irreducible: boolean;
  /** 不可约时的周期（1 = 非周期） */
  period: number | null;
}

export function chainStructure(P: number[][]): ChainStructure {
  const n = P.length;
  const R = reachability(P);
  const seen = new Array(n).fill(false);
  const classes: number[][] = [];
  for (let i = 0; i < n; i += 1) {
    if (seen[i]) continue;
    const cls: number[] = [];
    for (let j = 0; j < n; j += 1) {
      if (R[i][j] && R[j][i]) {
        cls.push(j);
        seen[j] = true;
      }
    }
    classes.push(cls);
  }
  const closedClasses = classes.filter((cls) => cls.every((i) => P[i].every((v, j) => v <= 0 || cls.includes(j))));
  const irreducible = classes.length === 1;
  const period = irreducible ? periodOf(P, classes[0]) : null;
  return { classes, closedClasses, irreducible, period };
}

/** 一个互通类的周期。BFS 层次法：周期 = gcd{ level(i) + 1 − level(j) : P_ij > 0，i、j 都在类中 } */
export function periodOf(P: number[][], cls: readonly number[]): number {
  const level = new Map<number, number>([[cls[0], 0]]);
  const queue = [cls[0]];
  while (queue.length) {
    const i = queue.shift() as number;
    P[i].forEach((v, j) => {
      if (v > 0 && cls.includes(j) && !level.has(j)) {
        level.set(j, (level.get(i) as number) + 1);
        queue.push(j);
      }
    });
  }
  let g = 0;
  cls.forEach((i) =>
    P[i].forEach((v, j) => {
      if (v > 0 && cls.includes(j)) g = gcd(g, Math.abs((level.get(i) as number) + 1 - (level.get(j) as number)));
    }),
  );
  return g || 1;
}

export interface StationaryResult {
  /** 唯一平稳分布（只有一个闭类时存在且唯一） */
  pi: number[] | null;
  unique: boolean;
  /** 从任意初始分布出发 π_n 是否收敛到 π（不可约且非周期） */
  converges: boolean;
  message: string;
}

/** 解 πP = π，Σπ = 1 */
export function stationaryDistribution(P: number[][]): StationaryResult {
  const n = P.length;
  const st = chainStructure(P);
  if (st.closedClasses.length !== 1) {
    return {
      pi: null,
      unique: false,
      converges: false,
      message: `该链有 ${st.closedClasses.length} 个闭类（进入后出不去的状态组），平稳分布不唯一，长期结果取决于初始状态。`,
    };
  }
  // (P^T − I) 的前 n−1 行 + 一行全 1
  const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => P[j][i] - (i === j ? 1 : 0)));
  A[n - 1] = new Array(n).fill(1);
  const b = new Array(n).fill(0);
  b[n - 1] = 1;
  const sol = solveLinear(A, b);
  if (!sol) return { pi: null, unique: false, converges: false, message: "线性方程组奇异，无法求出唯一平稳分布。" };
  const pi = sol.map((v) => (Math.abs(v) < 1e-12 ? 0 : v));
  const period = periodOf(P, st.closedClasses[0]);
  const converges = period === 1;
  let message: string;
  if (st.irreducible && converges) message = "链不可约且非周期：平稳分布唯一，并且从任何初始分布出发，π_n 都会收敛到它。";
  else if (st.irreducible) message = `链不可约但周期为 ${period}：平稳分布唯一，但 π_n 会周期性摆动，不一定收敛。`;
  else if (converges) message = "只有一个闭类且非周期：平稳分布唯一，不在闭类里的状态长期概率为 0。";
  else message = `只有一个闭类但周期为 ${period}：平稳分布唯一，但 π_n 不一定收敛。`;
  return { pi, unique: true, converges, message };
}

export interface MarkovSimulation {
  /** counts[k][j]：第 k 步处在页面 j 的用户数 */
  counts: number[][];
  users: number;
}

/** 让 users 个用户各自独立按转移矩阵跳转 steps 步 */
export function simulateUsers(P: number[][], pi0: readonly number[], users: number, steps: number, rng: Rng): MarkovSimulation {
  const n = P.length;
  const states = Array.from({ length: users }, () => sampleIndex(pi0, rng));
  const tally = () => {
    const c = new Array(n).fill(0);
    states.forEach((s) => (c[s] += 1));
    return c;
  };
  const counts = [tally()];
  for (let k = 1; k <= steps; k += 1) {
    for (let u = 0; u < users; u += 1) states[u] = sampleIndex(P[states[u]], rng);
    counts.push(tally());
  }
  return { counts, users };
}

/** 频率的标准误：sqrt(p(1−p)/N)，用来解释模拟频率与理论概率之间的正常差距 */
export function frequencySE(p: number, n: number): number {
  if (!(n > 0)) return 0;
  return Math.sqrt(Math.max(0, p * (1 - p)) / n);
}
