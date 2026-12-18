/**
 * 第 51—55 课（二维随机变量与联合分布）的全部计算逻辑。
 * 纯函数，不依赖 React：UI 只负责把结果画出来。
 *
 * 约定：JointTable 的 p[i][j] = P(X = xs[i], Y = ys[j])，行对应 X，列对应 Y。
 */
import { createRng, roundTo } from "../../phase08/utils/stats";

/** 概率总和 / 相等比较的容差 */
export const PROB_TOL = 1e-9;
/** 条件事件概率小于等于该值时，视为 0 */
export const ZERO_PROB = 1e-12;

export const ZERO_CONDITION_MESSAGE = "该条件事件概率为 0，无法使用普通条件概率公式计算。";

export interface JointTable {
  xs: number[];
  ys: number[];
  p: number[][];
}

export interface JointPoint {
  x: number;
  y: number;
  p: number;
  /** 结果编号，例如 A、B、C */
  label: string;
}

/* ------------------------------------------------------------------ */
/* 格式化                                                               */
/* ------------------------------------------------------------------ */

/** 概率显示：最多 4 位小数，去掉多余的 0，但至少保留 2 位。非有限数显示“—”。 */
export function fmtP(value: number): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  const rounded = roundTo(value, 4);
  let text = rounded.toFixed(4);
  while (text.endsWith("0") && text.split(".")[1].length > 2) {
    text = text.slice(0, -1);
  }
  return text;
}

export function fmtPct(value: number, digits = 1): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return `${roundTo(value * 100, digits).toFixed(digits)}%`;
}

/** 把一组数字写成 a + b + c 的形式 */
export function sumExpression(terms: readonly number[]): string {
  if (terms.length === 0) {
    return "0";
  }
  return terms.map(fmtP).join(" + ");
}

/* ------------------------------------------------------------------ */
/* 表格基础                                                             */
/* ------------------------------------------------------------------ */

export function cloneTable(table: JointTable): JointTable {
  return { xs: [...table.xs], ys: [...table.ys], p: table.p.map((row) => [...row]) };
}

export function tableTotal(table: JointTable): number {
  let total = 0;
  for (const row of table.p) {
    for (const value of row) {
      total += Number.isFinite(value) ? value : 0;
    }
  }
  return total;
}

export function maxCell(table: JointTable): number {
  let best = 0;
  for (const row of table.p) {
    for (const value of row) {
      if (Number.isFinite(value) && value > best) {
        best = value;
      }
    }
  }
  return best;
}

/** 把二维表按“行优先”展开成一维数组 */
export function flattenTable(table: JointTable): number[] {
  return table.p.flat();
}

/** 把一维数组按 xs.length × ys.length 还原成二维表（长度不足补 0） */
export function tableFromFlat(xs: number[], ys: number[], flat: readonly number[]): JointTable {
  return {
    xs: [...xs],
    ys: [...ys],
    p: xs.map((_, i) => ys.map((__, j) => flat[i * ys.length + j] ?? 0)),
  };
}

const LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** 二维表 → 点集（行优先，编号 A、B、C…） */
export function tableToPoints(table: JointTable): JointPoint[] {
  const points: JointPoint[] = [];
  table.xs.forEach((x, i) => {
    table.ys.forEach((y, j) => {
      points.push({ x, y, p: table.p[i]?.[j] ?? 0, label: LABELS[points.length] ?? String(points.length + 1) });
    });
  });
  return points;
}

/* ------------------------------------------------------------------ */
/* 合法性检查                                                           */
/* ------------------------------------------------------------------ */

export interface JointValidation {
  ok: boolean;
  /** 所有概率之和 */
  sum: number;
  /** 每个概率是否都在 [0,1] 且是有限数 */
  rangeOk: boolean;
  /** 总和是否等于 1 */
  sumOk: boolean;
  issues: string[];
}

export function validateJointDistribution(table: JointTable): JointValidation {
  const issues: string[] = [];
  let rangeOk = true;

  if (table.xs.length === 0 || table.ys.length === 0) {
    issues.push("联合分布表至少需要 1 个 X 取值和 1 个 Y 取值。");
    return { ok: false, sum: 0, rangeOk: false, sumOk: false, issues };
  }
  if (table.p.length !== table.xs.length || table.p.some((row) => row.length !== table.ys.length)) {
    issues.push("概率表的行数、列数必须与 X、Y 的取值个数一致。");
    return { ok: false, sum: 0, rangeOk: false, sumOk: false, issues };
  }

  table.p.forEach((row, i) => {
    row.forEach((value, j) => {
      if (!Number.isFinite(value)) {
        rangeOk = false;
        issues.push(`P(X=${table.xs[i]}, Y=${table.ys[j]}) 不是有效的数字。`);
      } else if (value < 0 || value > 1) {
        rangeOk = false;
        issues.push(`P(X=${table.xs[i]}, Y=${table.ys[j]}) = ${fmtP(value)} 不在 0 到 1 之间。`);
      }
    });
  });

  const sum = tableTotal(table);
  const sumOk = Math.abs(sum - 1) <= PROB_TOL;
  if (!sumOk) {
    issues.push(`所有联合概率之和为 ${fmtP(sum)}，必须等于 1（还差 ${fmtP(1 - sum)}）。`);
  }
  return { ok: rangeOk && sumOk, sum, rangeOk, sumOk, issues };
}

/* ------------------------------------------------------------------ */
/* 联合概率                                                             */
/* ------------------------------------------------------------------ */

function indexOfValue(values: readonly number[], target: number): number {
  return values.findIndex((v) => Math.abs(v - target) <= PROB_TOL);
}

/** P(X=x, Y=y)；取值不在表中时概率为 0 */
export function calculateJointProbability(table: JointTable, x: number, y: number): number {
  const i = indexOfValue(table.xs, x);
  const j = indexOfValue(table.ys, y);
  if (i < 0 || j < 0) {
    return 0;
  }
  const value = table.p[i]?.[j] ?? 0;
  return Number.isFinite(value) ? value : 0;
}

/** 总和不为 1 时，按比例缩放成合法分布；总和为 0 时平均分配 */
export function normalizeJoint(table: JointTable): JointTable {
  const total = tableTotal(table);
  const cells = table.xs.length * table.ys.length;
  if (cells === 0) {
    return cloneTable(table);
  }
  return {
    xs: [...table.xs],
    ys: [...table.ys],
    p: table.p.map((row) => row.map((value) => (total > ZERO_PROB ? Math.max(0, value) / total : 1 / cells))),
  };
}

/**
 * 修改其中一个概率后，按比例缩放其余概率，使总和恰好为 1。
 * 以 1/10000 为单位做整数运算，保证结果相加精确等于 1。
 */
export function rebalanceJoint(probs: readonly number[], index: number, newValue: number): number[] {
  const count = probs.length;
  if (count === 0) {
    return [];
  }
  if (count === 1) {
    return [1];
  }
  const UNIT = 10000;
  const target = Math.round(Math.min(1, Math.max(0, Number.isFinite(newValue) ? newValue : 0)) * UNIT);
  const remaining = UNIT - target;
  const others = probs.map((_, i) => i).filter((i) => i !== index);
  const otherSum = others.reduce((sum, i) => sum + Math.max(0, Number.isFinite(probs[i]) ? probs[i] : 0), 0);

  const raw = others.map((i) => (otherSum > 0 ? (Math.max(0, probs[i]) * remaining) / otherSum : remaining / others.length));
  const floors = raw.map((r) => Math.floor(r + 1e-9));
  let leftover = remaining - floors.reduce((sum, f) => sum + f, 0);
  const order = raw.map((r, k) => ({ k, frac: r - Math.floor(r + 1e-9) })).sort((a, b) => b.frac - a.frac);
  for (const { k } of order) {
    if (leftover <= 0) {
      break;
    }
    floors[k] += 1;
    leftover -= 1;
  }

  const result = probs.map(() => 0);
  result[index] = target / UNIT;
  others.forEach((i, k) => {
    result[i] = floors[k] / UNIT;
  });
  return result;
}

/* ------------------------------------------------------------------ */
/* 联合分布函数                                                         */
/* ------------------------------------------------------------------ */

export interface JointCdfResult {
  /** F(x, y) = P(X≤x, Y≤y) */
  value: number;
  /** 同时满足 X≤x 且 Y≤y 的结果 */
  both: JointPoint[];
  /** 只看 X≤x 的结果（不管 Y） */
  xOnly: JointPoint[];
  /** 只看 Y≤y 的结果（不管 X） */
  yOnly: JointPoint[];
  /** 满足 X≤x 的所有概率之和 */
  xOnlyProbability: number;
  /** 满足 Y≤y 的所有概率之和 */
  yOnlyProbability: number;
}

/** F(x,y)=P(X≤x, Y≤y)：只累加同时满足两个条件的点 */
export function calculateJointDistributionFunction(points: readonly JointPoint[], x: number, y: number): JointCdfResult {
  const sat = (value: number, bound: number) => value <= bound + PROB_TOL;
  const both = points.filter((pt) => sat(pt.x, x) && sat(pt.y, y));
  const xOnly = points.filter((pt) => sat(pt.x, x));
  const yOnly = points.filter((pt) => sat(pt.y, y));
  const total = (list: JointPoint[]) => list.reduce((sum, pt) => sum + (Number.isFinite(pt.p) ? pt.p : 0), 0);
  return {
    value: total(both),
    both,
    xOnly,
    yOnly,
    xOnlyProbability: total(xOnly),
    yOnlyProbability: total(yOnly),
  };
}

/* ------------------------------------------------------------------ */
/* 边缘分布                                                             */
/* ------------------------------------------------------------------ */

export interface MarginalEntry {
  value: number;
  probability: number;
  /** 参与求和的联合概率 */
  terms: number[];
}

/** P(X=x_i) = 第 i 行之和 */
export function calculateMarginalDistributionX(table: JointTable): MarginalEntry[] {
  return table.xs.map((x, i) => {
    const terms = (table.p[i] ?? []).map((v) => (Number.isFinite(v) ? v : 0));
    return { value: x, probability: terms.reduce((a, b) => a + b, 0), terms };
  });
}

/** P(Y=y_j) = 第 j 列之和 */
export function calculateMarginalDistributionY(table: JointTable): MarginalEntry[] {
  return table.ys.map((y, j) => {
    const terms = table.xs.map((_, i) => {
      const v = table.p[i]?.[j] ?? 0;
      return Number.isFinite(v) ? v : 0;
    });
    return { value: y, probability: terms.reduce((a, b) => a + b, 0), terms };
  });
}

/* ------------------------------------------------------------------ */
/* 条件分布                                                             */
/* ------------------------------------------------------------------ */

export type ConditionAxis = "X" | "Y";

export interface ConditionalEntry {
  /** 被求分布的变量的取值（given=X 时是 y，given=Y 时是 x） */
  value: number;
  /** 联合概率（分子） */
  joint: number;
  /** 条件概率 = joint / conditionProbability */
  conditional: number;
  /** 同一变量的边缘概率（不附加条件） */
  marginal: number;
}

export type ConditionalResult =
  | {
      ok: true;
      given: ConditionAxis;
      /** 条件取值 */
      givenValue: number;
      /** 条件事件概率（分母） */
      conditionProbability: number;
      entries: ConditionalEntry[];
    }
  | {
      ok: false;
      given: ConditionAxis;
      givenValue: number;
      conditionProbability: number;
      reason: string;
      entries: ConditionalEntry[];
    };

/**
 * 条件分布：
 *   given = "X" 时返回 P(Y=y | X=x) = P(X=x, Y=y) / P(X=x)
 *   given = "Y" 时返回 P(X=x | Y=y) = P(X=x, Y=y) / P(Y=y)
 * 条件事件概率为 0（或不是有效的数）时不做除法，返回 ok=false 与提示文字。
 */
export function calculateConditionalDistribution(table: JointTable, given: ConditionAxis, givenIndex: number): ConditionalResult {
  const rowMode = given === "X";
  const givenValues = rowMode ? table.xs : table.ys;
  const otherValues = rowMode ? table.ys : table.xs;
  const marginalGiven = rowMode ? calculateMarginalDistributionX(table) : calculateMarginalDistributionY(table);
  const marginalOther = rowMode ? calculateMarginalDistributionY(table) : calculateMarginalDistributionX(table);

  const givenValue = givenValues[givenIndex];
  const conditionProbability = marginalGiven[givenIndex]?.probability ?? 0;
  const jointCells = marginalGiven[givenIndex]?.terms ?? [];

  const base = otherValues.map((value, k) => ({
    value,
    joint: jointCells[k] ?? 0,
    marginal: marginalOther[k]?.probability ?? 0,
  }));

  if (givenValue === undefined || !Number.isFinite(conditionProbability) || conditionProbability <= ZERO_PROB) {
    return {
      ok: false,
      given,
      givenValue: givenValue ?? NaN,
      conditionProbability: Number.isFinite(conditionProbability) ? conditionProbability : 0,
      reason: ZERO_CONDITION_MESSAGE,
      entries: base.map((b) => ({ ...b, conditional: 0 })),
    };
  }

  return {
    ok: true,
    given,
    givenValue,
    conditionProbability,
    entries: base.map((b) => ({ ...b, conditional: b.joint / conditionProbability })),
  };
}

/* ------------------------------------------------------------------ */
/* 预设数据                                                             */
/* ------------------------------------------------------------------ */

/** 第 52、54、55 课：设备 A、B 的故障联合分布（X、Y：0=正常，1=故障） */
export const FAULT_TABLE: JointTable = {
  xs: [0, 1],
  ys: [0, 1],
  p: [
    [0.7, 0.1],
    [0.15, 0.05],
  ],
};

export const FAULT_MEANINGS: string[][] = [
  ["两台设备都正常", "只有 B 故障"],
  ["只有 A 故障", "两台设备都故障"],
];

/** 第 53 课：销量联合分布（X：商品 A 销量，Y：商品 B 销量） */
export const SALES_JOINT_TABLE: JointTable = {
  xs: [5, 10, 15],
  ys: [10, 20],
  p: [
    [0.2, 0.15],
    [0.25, 0.2],
    [0.1, 0.1],
  ],
};

export const SALES_JOINT_POINTS: JointPoint[] = tableToPoints(SALES_JOINT_TABLE);

export interface ThresholdPreset {
  id: string;
  label: string;
  x: number;
  y: number;
  note: string;
}

export const THRESHOLD_PRESETS: ThresholdPreset[] = [
  { id: "small", label: "小销量区域", x: 5, y: 10, note: "A 最多卖 5 件、B 最多卖 10 件" },
  { id: "medium", label: "中等销量区域", x: 10, y: 20, note: "A 最多卖 10 件、B 最多卖 20 件（本课例题）" },
  { id: "large", label: "大销量区域", x: 15, y: 20, note: "A 最多卖 15 件、B 最多卖 20 件：包含所有结果" },
];

/* ------------------------------------------------------------------ */
/* 随机模拟                                                             */
/* ------------------------------------------------------------------ */

export interface JointSimulation {
  days: number;
  /** counts[i][j]：(xs[i], ys[j]) 出现的天数 */
  counts: number[][];
  /** frequencies[i][j] = counts[i][j] / days */
  frequencies: number[][];
}

/** 按联合分布抽样 days 次；同一个 seed 的结果完全相同。分布总和不为 1 时按比例归一化后抽样。 */
export function simulateJoint(table: JointTable, days: number, seed: number): JointSimulation {
  const rows = table.xs.length;
  const cols = table.ys.length;
  const counts = table.xs.map(() => table.ys.map(() => 0));
  const n = Math.max(0, Math.floor(Number.isFinite(days) ? days : 0));
  const total = tableTotal(table);
  if (n > 0 && rows > 0 && cols > 0 && total > ZERO_PROB) {
    const cumulative: number[] = [];
    let running = 0;
    for (const value of table.p.flat()) {
      running += Math.max(0, Number.isFinite(value) ? value : 0) / total;
      cumulative.push(running);
    }
    const rng = createRng(seed);
    for (let d = 0; d < n; d += 1) {
      const u = rng();
      let k = cumulative.findIndex((c) => u < c);
      if (k < 0) {
        k = cumulative.length - 1;
      }
      counts[Math.floor(k / cols)][k % cols] += 1;
    }
  }
  return {
    days: n,
    counts,
    frequencies: counts.map((row) => row.map((c) => (n > 0 ? c / n : 0))),
  };
}

/* ------------------------------------------------------------------ */
/* 第 51 课：销量与利润                                                  */
/* ------------------------------------------------------------------ */

export interface SalesRecord {
  day: string;
  /** 商品 A 销量 */
  x: number;
  /** 商品 B 销量 */
  y: number;
}

export const WEEK_RECORDS: SalesRecord[] = [
  { day: "周一", x: 10, y: 20 },
  { day: "周二", x: 12, y: 18 },
  { day: "周三", x: 15, y: 25 },
  { day: "周四", x: 8, y: 16 },
  { day: "周五", x: 20, y: 30 },
];

export const PROFIT_A = 5;
export const PROFIT_B = 3;

/** Z = a·X + b·Y */
export function salesProfit(x: number, y: number, a: number, b: number): number {
  const z = a * x + b * y;
  return Number.isFinite(z) ? z : 0;
}

export function meanOf(values: readonly number[]): number | null {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) {
    return null;
  }
  return finite.reduce((a, b) => a + b, 0) / finite.length;
}

export interface SalesSummary {
  count: number;
  meanX: number | null;
  meanY: number | null;
  meanProfit: number | null;
  profits: number[];
}

export function summarizeSales(records: readonly SalesRecord[], a: number, b: number): SalesSummary {
  const profits = records.map((r) => salesProfit(r.x, r.y, a, b));
  return {
    count: records.length,
    meanX: meanOf(records.map((r) => r.x)),
    meanY: meanOf(records.map((r) => r.y)),
    meanProfit: meanOf(profits),
    profits,
  };
}

/** 随机生成一天的销量 (X, Y)：X 为 6~22 的整数，Y 大致随 X 增减并带随机波动 */
export function generateSalesDay(seed: number): { x: number; y: number } {
  const rng = createRng(seed);
  const x = 6 + Math.floor(rng() * 17);
  const noise = (rng() - 0.5) * 10;
  const y = Math.min(40, Math.max(5, Math.round(1.2 * x + noise)));
  return { x, y };
}

/** 按销量 (x, y) 统计每种组合出现的次数，用于“商品销量组合图” */
export function countCombinations(records: readonly SalesRecord[]): { x: number; y: number; count: number }[] {
  const map = new Map<string, { x: number; y: number; count: number }>();
  for (const r of records) {
    const key = `${r.x},${r.y}`;
    const entry = map.get(key);
    if (entry) {
      entry.count += 1;
    } else {
      map.set(key, { x: r.x, y: r.y, count: 1 });
    }
  }
  return [...map.values()].sort((u, v) => u.x - v.x || u.y - v.y);
}
