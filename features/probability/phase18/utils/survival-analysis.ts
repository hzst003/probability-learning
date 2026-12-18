/**
 * 第 95 课：Kaplan–Meier 生存分析（右删失数据）。
 * 风险集规则：在时刻 t_i，风险集 n_i = 观察时间 ≥ t_i 的设备数。
 * 与故障同一时刻删失的设备仍计入该时刻的风险集（删失视为发生在故障之后）。
 */
import type { Rng } from "../../phase14/utils/random";

export interface SurvivalRecord {
  id: string;
  /** 观察时间（小时） */
  time: number;
  /** true：观察到故障；false：右删失（观察结束时仍正常） */
  event: boolean;
}

export const SAMPLE_RECORDS: SurvivalRecord[] = [
  { id: "A", time: 100, event: true },
  { id: "B", time: 150, event: true },
  { id: "C", time: 200, event: false },
  { id: "D", time: 250, event: true },
  { id: "E", time: 300, event: false },
  { id: "F", time: 350, event: true },
];

export interface KMRow {
  time: number;
  /** 该时刻之前（含该时刻）仍处于风险集的设备数 */
  atRisk: number;
  /** 该时刻的故障数 */
  events: number;
  /** 该时刻的删失数 */
  censored: number;
  /** 条件生存比例 1 − d/n（只有故障时 < 1） */
  factor: number;
  /** 离散风险 d/n */
  hazard: number;
  /** 该时刻之后的 Ŝ(t) */
  survival: number;
  /** Greenwood 标准误 */
  se: number;
}

export interface KMResult {
  rows: KMRow[];
  total: number;
  events: number;
  censored: number;
  /** 阶梯曲线顶点：(0,1) 起，每个故障时刻下降 */
  steps: { time: number; survival: number }[];
  /** 中位生存时间：Ŝ(t) ≤ 0.5 的最小时刻；曲线没有降到 0.5 及以下时为 null */
  median: number | null;
  maxTime: number;
}

export function validateRecords(records: readonly SurvivalRecord[]): string[] {
  const errors: string[] = [];
  records.forEach((r, i) => {
    if (!Number.isFinite(r.time) || r.time <= 0) errors.push(`第 ${i + 1} 行（${r.id || "未命名"}）的观察时间必须是大于 0 的数`);
  });
  return errors;
}

export function kaplanMeier(input: readonly SurvivalRecord[]): KMResult {
  const records = input.filter((r) => Number.isFinite(r.time) && r.time > 0);
  const times = [...new Set(records.map((r) => r.time))].sort((a, b) => a - b);
  let S = 1;
  let greenwood = 0;
  const rows: KMRow[] = [];
  const steps = [{ time: 0, survival: 1 }];
  let median: number | null = null;
  times.forEach((t) => {
    const atRisk = records.filter((r) => r.time >= t).length;
    const events = records.filter((r) => r.time === t && r.event).length;
    const censored = records.filter((r) => r.time === t && !r.event).length;
    const hazard = atRisk > 0 ? events / atRisk : 0;
    const factor = 1 - hazard;
    if (events > 0) {
      S *= factor;
      if (atRisk > events) greenwood += events / (atRisk * (atRisk - events));
      steps.push({ time: t, survival: S });
      if (median === null && S <= 0.5 + 1e-12) median = t;
    }
    const se = S > 0 && atRisk > events ? S * Math.sqrt(greenwood) : 0;
    rows.push({ time: t, atRisk, events, censored, factor, hazard, survival: S, se });
  });
  return {
    rows,
    total: records.length,
    events: records.filter((r) => r.event).length,
    censored: records.filter((r) => !r.event).length,
    steps,
    median,
    maxTime: times.length ? times[times.length - 1] : 0,
  };
}

/** Ŝ(t)：右连续阶梯函数。超过最大观察时间时返回 null（无法估计） */
export function survivalAt(km: KMResult, t: number): number | null {
  if (t < 0) return 1;
  if (t > km.maxTime) {
    const last = km.steps[km.steps.length - 1];
    return last.survival === 0 ? 0 : null;
  }
  let S = 1;
  km.steps.forEach((s) => {
    if (s.time <= t) S = s.survival;
  });
  return S;
}

/** 错误做法 1：把删失当成故障，直接算经验生存比例 */
export function naiveAllEvents(records: readonly SurvivalRecord[], t: number): number {
  const n = records.length;
  return n ? records.filter((r) => r.time > t).length / n : NaN;
}

/** 错误做法 2：直接删掉删失数据，只用故障设备计算 */
export function naiveDropCensored(records: readonly SurvivalRecord[], t: number): number {
  const ev = records.filter((r) => r.event);
  return ev.length ? ev.filter((r) => r.time > t).length / ev.length : NaN;
}

/** CSV 解析：编号,时间,是否故障（1/0、是/否、true/false、故障/删失） */
export function parseCsv(text: string): { records: SurvivalRecord[]; errors: string[] } {
  const records: SurvivalRecord[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== "");
  lines.forEach((line, idx) => {
    const cells = line.split(/[,，;\t]/).map((c) => c.trim());
    if (idx === 0 && !Number.isFinite(Number(cells[1]))) return;
    if (cells.length < 3) {
      errors.push(`第 ${idx + 1} 行列数不足（需要：编号,时间,是否故障）`);
      return;
    }
    const time = Number(cells[1]);
    const flag = cells[2].toLowerCase();
    const event = ["1", "是", "true", "yes", "y", "故障"].includes(flag) ? true : ["0", "否", "false", "no", "n", "删失"].includes(flag) ? false : null;
    if (!Number.isFinite(time) || time <= 0) {
      errors.push(`第 ${idx + 1} 行时间“${cells[1]}”无效`);
      return;
    }
    if (event === null) {
      errors.push(`第 ${idx + 1} 行“是否故障”应为 1/0 或 是/否`);
      return;
    }
    records.push({ id: cells[0] || `M${records.length + 1}`, time, event });
  });
  return { records, errors };
}

export function toCsv(records: readonly SurvivalRecord[]): string {
  return ["编号,时间,是否故障", ...records.map((r) => `${r.id},${r.time},${r.event ? 1 : 0}`)].join("\n");
}

/**
 * 模拟 n 台机器：真实寿命 ~ Weibull(形状 k, 尺度 λ)，
 * 每台机器在 [0.3, 1]×观察期 内的某时刻开始被观察到期（交错入组），超过则右删失。
 */
export function simulateMachines(n: number, shape: number, scale: number, studyEnd: number, rng: Rng): SurvivalRecord[] {
  return Array.from({ length: n }, (_, i) => {
    const life = scale * (-Math.log(1 - rng())) ** (1 / shape);
    const followUp = studyEnd * (0.3 + 0.7 * rng());
    const time = Math.max(1, Math.round(Math.min(life, followUp)));
    return { id: `M${String(i + 1).padStart(3, "0")}`, time, event: life <= followUp };
  });
}

export function weibullSurvival(t: number, shape: number, scale: number): number {
  return Math.exp(-((Math.max(0, t) / scale) ** shape));
}
