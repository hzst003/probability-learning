/**
 * 第 91 课：机器运行状态随机过程。
 * 状态空间 {0 正常运行, 1 轻微故障, 2 严重故障, 3 维修中}，每隔 Δ 小时检查一次。
 *
 * 两种状态变化规则：
 * - memoryless：下一次检查的状态只由当前状态和“每次检查的变化概率”决定；
 * - aging：机器连续正常运行越久，离开“正常运行”的概率越大（依赖历史，
 *   只看当前状态无法确定下一步概率，因此不是以这 4 个状态为状态空间的马尔可夫链）。
 */
import type { Rng } from "../../phase14/utils/random";

export const MACHINE_STATES = [0, 1, 2, 3] as const;
export type MachineState = (typeof MACHINE_STATES)[number];

export const MACHINE_STATE_LABELS: Record<MachineState, string> = {
  0: "正常运行",
  1: "轻微故障",
  2: "严重故障",
  3: "维修中",
};

export const MACHINE_STATE_COLORS: Record<MachineState, string> = {
  0: "#16A34A",
  1: "#F59E0B",
  2: "#DC2626",
  3: "#2563EB",
};

export type ChangeRule = "memoryless" | "aging";

/** 每次检查时“从行状态变到列状态”的概率；对角线（保持不变）由 1 − 其余之和自动得到 */
export const DEFAULT_CHANGE_PROBS: number[][] = [
  [0, 0.08, 0.02, 0],
  [0, 0, 0.15, 0.35],
  [0, 0, 0, 0.6],
  [0.5, 0, 0, 0],
];

export interface MachineParams {
  /** 模拟时长（小时） */
  hours: number;
  /** 检查间隔（小时） */
  interval: number;
  initial: MachineState;
  /** 4×4，只使用非对角元素 */
  change: number[][];
  rule: ChangeRule;
  /** aging 规则：每连续正常运行 1 小时，离开正常状态的概率放大的比例 */
  agingPerHour: number;
}

export interface PathPoint {
  step: number;
  /** 检查时刻（小时） */
  time: number;
  state: MachineState;
}

export function isMachineState(v: number): v is MachineState {
  return v === 0 || v === 1 || v === 2 || v === 3;
}

/** 由非对角变化概率补全一整行（对角 = 1 − 其余之和），并检查合法性 */
export function completeRows(change: number[][]): { matrix: number[][]; errors: string[] } {
  const errors: string[] = [];
  const matrix = MACHINE_STATES.map((i) => {
    const row = MACHINE_STATES.map((j) => (i === j ? 0 : change[i]?.[j] ?? 0));
    row.forEach((p, j) => {
      if (i !== j && (!Number.isFinite(p) || p < 0 || p > 1)) {
        errors.push(`“${MACHINE_STATE_LABELS[i]} → ${MACHINE_STATE_LABELS[j as MachineState]}”的概率必须在 0 到 1 之间`);
      }
    });
    const off = row.reduce((s, p) => s + (Number.isFinite(p) ? p : 0), 0);
    if (off > 1 + 1e-9) {
      errors.push(`从“${MACHINE_STATE_LABELS[i]}”出发的变化概率之和为 ${off.toFixed(3)}，超过 1`);
    }
    row[i] = Math.max(0, 1 - off);
    return row;
  });
  return { matrix, errors };
}

export function validateMachineParams(p: MachineParams): string[] {
  const errors: string[] = [];
  if (!(p.hours > 0) || p.hours > 24 * 30) errors.push("模拟时长需在 0～720 小时之间");
  if (!(p.interval > 0)) errors.push("检查间隔必须大于 0");
  if (p.interval > p.hours) errors.push("检查间隔不能超过模拟时长");
  if (p.hours / p.interval > 5000) errors.push("检查次数过多（超过 5000 次），请增大检查间隔");
  if (!(p.agingPerHour >= 0)) errors.push("老化系数不能为负");
  errors.push(...completeRows(p.change).errors);
  return errors;
}

/** 当前规则下，下一次检查的状态概率（aging 规则需要知道连续正常运行时长） */
export function nextStateProbs(matrix: number[][], state: MachineState, rule: ChangeRule, normalHours: number, agingPerHour: number): number[] {
  const row = matrix[state].slice();
  if (rule === "aging" && state === 0) {
    const factor = 1 + agingPerHour * normalHours;
    let off = 0;
    for (let j = 1; j < 4; j += 1) {
      row[j] *= factor;
      off += row[j];
    }
    if (off > 1) {
      for (let j = 1; j < 4; j += 1) row[j] /= off;
      off = 1;
    }
    row[0] = 1 - off;
  }
  return row;
}

/** 按概率向量抽取一个下标（逆变换法） */
export function sampleIndex(probs: readonly number[], rng: Rng): number {
  const u = rng();
  let acc = 0;
  for (let i = 0; i < probs.length; i += 1) {
    acc += probs[i];
    if (u < acc) return i;
  }
  for (let i = probs.length - 1; i >= 0; i -= 1) if (probs[i] > 0) return i;
  return probs.length - 1;
}

export function stepCount(hours: number, interval: number): number {
  return Math.max(1, Math.floor(hours / interval + 1e-9));
}

/** 生成一条样本路径：X_0, X_1, …, X_n（第 k 次检查时刻为 kΔ） */
export function simulateMachine(p: MachineParams, rng: Rng): PathPoint[] {
  const { matrix } = completeRows(p.change);
  const n = stepCount(p.hours, p.interval);
  const path: PathPoint[] = [{ step: 0, time: 0, state: p.initial }];
  let state: MachineState = p.initial;
  let normalHours = 0;
  for (let k = 1; k <= n; k += 1) {
    const probs = nextStateProbs(matrix, state, p.rule, normalHours, p.agingPerHour);
    const next = sampleIndex(probs, rng) as MachineState;
    normalHours = next === 0 ? (state === 0 ? normalHours + p.interval : 0) : 0;
    state = next;
    path.push({ step: k, time: Math.round(k * p.interval * 1e6) / 1e6, state });
  }
  return path;
}

export interface MachineStats {
  observations: number;
  counts: number[];
  frequencies: number[];
  changes: number;
  /** 从正常运行或维修中进入轻微 / 严重故障的次数 */
  failures: number;
  severe: number;
  normalRatio: number;
  /** 转移次数矩阵：transitions[i][j] = 从 i 到 j 的次数 */
  transitions: number[][];
}

/** 由路径重新统计（只依赖路径本身，便于与图表一一对应） */
export function machineStats(path: readonly PathPoint[]): MachineStats {
  const counts = [0, 0, 0, 0];
  const transitions = MACHINE_STATES.map(() => [0, 0, 0, 0]);
  let changes = 0;
  let failures = 0;
  let severe = 0;
  path.forEach((pt, i) => {
    counts[pt.state] += 1;
    if (i === 0) return;
    const prev = path[i - 1].state;
    transitions[prev][pt.state] += 1;
    if (prev !== pt.state) {
      changes += 1;
      if ((prev === 0 || prev === 3) && (pt.state === 1 || pt.state === 2)) failures += 1;
      if (pt.state === 2) severe += 1;
    }
  });
  const total = path.length;
  return {
    observations: total,
    counts,
    frequencies: counts.map((c) => (total > 0 ? c / total : 0)),
    changes,
    failures,
    severe,
    normalRatio: total > 0 ? counts[0] / total : 0,
    transitions,
  };
}

/** 把路径压缩成“状态段”，用于时间轴：[start, end) 内处于 state */
export function pathSegments(path: readonly PathPoint[], interval: number): { start: number; end: number; state: MachineState }[] {
  const segs: { start: number; end: number; state: MachineState }[] = [];
  path.forEach((pt) => {
    const end = pt.time + interval;
    const last = segs[segs.length - 1];
    if (last && last.state === pt.state) last.end = end;
    else segs.push({ start: pt.time, end, state: pt.state });
  });
  return segs;
}

/** 多条路径在第 k 次检查时的状态分布：说明“固定时刻的 X(t) 是一个随机变量” */
export function distributionAtStep(paths: readonly PathPoint[][], k: number): number[] {
  const counts = [0, 0, 0, 0];
  let total = 0;
  paths.forEach((path) => {
    const pt = path[Math.min(k, path.length - 1)];
    if (pt) {
      counts[pt.state] += 1;
      total += 1;
    }
  });
  return counts.map((c) => (total > 0 ? c / total : 0));
}
