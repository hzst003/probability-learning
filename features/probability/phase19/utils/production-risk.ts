/**
 * 第 98 课：生产风险模拟器。
 *
 * 每一天的模拟规则（事件之间的依赖关系）：
 * 1. 原材料批次：每天一个批次，以概率 pRaw 异常（与设备故障相互独立）。
 * 2. 设备故障：每个运行小时以概率 pFail 发生一次故障，各小时相互独立 → 故障次数 ~ Binomial(H, pFail)。
 *    每次故障停机 repairHours 小时（当天停机总时长不超过 H）。
 * 3. 实际产量 = 计划产量 × (H − 停机小时) / H（四舍五入），停机直接造成减产。
 * 4. 产品缺陷：给定当天原材料状态，各产品独立。
 *    原材料正常：P(缺陷) = pDefect；原材料异常：P(缺陷) = min(1, pDefect × 放大倍数)。（条件概率）
 * 5. 缺陷品以概率 pRework 可以返工，否则直接报废；返工后以概率 pScrapAfterRework 仍不合格而报废。
 * 6. 合格产量低于“计划 × 交付达标线”的日子记为生产延迟。
 */
import type { Rng } from "../../phase14/utils/random";

export interface RiskParams {
  unitsPerDay: number;
  days: number;
  hoursPerDay: number;
  /** 每天原材料批次异常的概率 */
  pRaw: number;
  /** 每运行 1 小时设备故障的概率 */
  pFail: number;
  /** 每次故障停机维修的小时数 */
  repairHours: number;
  /** 原材料正常时单件缺陷概率 */
  pDefect: number;
  /** 原材料异常时缺陷概率的放大倍数 */
  rawMultiplier: number;
  /** P(可返工 | 缺陷) */
  pRework: number;
  /** P(报废 | 返工)：返工后仍不合格 */
  pScrapAfterRework: number;
  /** 合格产量达到计划的比例下限（低于即为延迟） */
  deliveryTarget: number;
  unitCost: number;
  repairCost: number;
  reworkCost: number;
  scrapLoss: number;
  downtimeLossPerHour: number;
}

export const DEFAULT_RISK: RiskParams = {
  unitsPerDay: 1000,
  days: 30,
  hoursPerDay: 16,
  pRaw: 0.05,
  pFail: 0.01,
  repairHours: 2,
  pDefect: 0.02,
  rawMultiplier: 3,
  pRework: 0.7,
  pScrapAfterRework: 0.1,
  deliveryTarget: 0.95,
  unitCost: 50,
  repairCost: 2000,
  reworkCost: 15,
  scrapLoss: 80,
  downtimeLossPerHour: 1500,
};

export const RISK_LIMITS = {
  unitsPerDay: [1, 20000],
  days: [1, 365],
  hoursPerDay: [1, 24],
  repairHours: [0, 24],
  rawMultiplier: [1, 50],
  deliveryTarget: [0, 1],
} as const;

export function validateRiskParams(p: RiskParams): string[] {
  const errors: string[] = [];
  const prob: [keyof RiskParams, string][] = [
    ["pRaw", "原材料不合格概率"],
    ["pFail", "机器每小时故障概率"],
    ["pDefect", "加工缺陷概率"],
    ["pRework", "返工概率"],
    ["pScrapAfterRework", "返工后报废概率"],
    ["deliveryTarget", "交付达标线"],
  ];
  prob.forEach(([k, name]) => {
    const v = p[k];
    if (!Number.isFinite(v) || v < 0 || v > 1) errors.push(`${name}必须在 0～1 之间`);
  });
  const ints: [keyof RiskParams, string, number, number][] = [
    ["unitsPerDay", "每天生产数量", ...RISK_LIMITS.unitsPerDay],
    ["days", "模拟天数", ...RISK_LIMITS.days],
    ["hoursPerDay", "每天运行小时数", ...RISK_LIMITS.hoursPerDay],
  ];
  ints.forEach(([k, name, lo, hi]) => {
    const v = p[k];
    if (!Number.isInteger(v) || v < lo || v > hi) errors.push(`${name}必须是 ${lo}～${hi} 的整数`);
  });
  if (!(p.repairHours >= 0 && p.repairHours <= 24)) errors.push("每次维修停机小时数必须在 0～24 之间");
  if (!(p.rawMultiplier >= 1 && p.rawMultiplier <= 50)) errors.push("原材料异常时缺陷放大倍数必须在 1～50 之间");
  (["unitCost", "repairCost", "reworkCost", "scrapLoss", "downtimeLossPerHour"] as const).forEach((k) => {
    if (!Number.isFinite(p[k]) || p[k] < 0) errors.push("成本参数不能为负数");
  });
  return [...new Set(errors)];
}

/** 二项分布抽样：几何跳跃法，精确且期望耗时 O(np) */
export function binomialSample(n: number, p: number, rng: Rng): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (p > 0.5) return n - binomialSample(n, 1 - p, rng);
  const logq = Math.log(1 - p);
  let count = 0;
  let pos = 0;
  for (;;) {
    pos += Math.floor(Math.log(1 - rng()) / logq) + 1;
    if (pos > n) return count;
    count += 1;
  }
}

export function binomialPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  let logC = 0;
  for (let i = 1; i <= k; i += 1) logC += Math.log(n - k + i) - Math.log(i);
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function defectProbability(p: RiskParams, rawAbnormal: boolean): number {
  return rawAbnormal ? Math.min(1, p.pDefect * p.rawMultiplier) : p.pDefect;
}

export interface DayResult {
  day: number;
  rawAbnormal: boolean;
  failures: number;
  downtime: number;
  produced: number;
  defects: number;
  reworked: number;
  scrapped: number;
  good: number;
  delayed: boolean;
  productionCost: number;
  repairCost: number;
  reworkCost: number;
  scrapCost: number;
  downtimeCost: number;
  /** 风险损失 = 维修 + 返工 + 报废 + 停机（不含正常生产成本） */
  riskLoss: number;
  totalCost: number;
}

export function simulateDay(p: RiskParams, day: number, rng: Rng): DayResult {
  const rawAbnormal = rng() < p.pRaw;
  const failures = binomialSample(p.hoursPerDay, p.pFail, rng);
  const downtime = Math.min(p.hoursPerDay, failures * p.repairHours);
  const produced = Math.round((p.unitsPerDay * (p.hoursPerDay - downtime)) / p.hoursPerDay);
  const defects = binomialSample(produced, defectProbability(p, rawAbnormal), rng);
  const reworked = binomialSample(defects, p.pRework, rng);
  const reworkFailed = binomialSample(reworked, p.pScrapAfterRework, rng);
  const scrapped = defects - reworked + reworkFailed;
  const good = produced - scrapped;
  const productionCost = produced * p.unitCost;
  const repairCost = failures * p.repairCost;
  const reworkCost = reworked * p.reworkCost;
  const scrapCost = scrapped * p.scrapLoss;
  const downtimeCost = downtime * p.downtimeLossPerHour;
  const riskLoss = repairCost + reworkCost + scrapCost + downtimeCost;
  return {
    day,
    rawAbnormal,
    failures,
    downtime,
    produced,
    defects,
    reworked,
    scrapped,
    good,
    delayed: good < p.unitsPerDay * p.deliveryTarget - 1e-9,
    productionCost,
    repairCost,
    reworkCost,
    scrapCost,
    downtimeCost,
    riskLoss,
    totalCost: productionCost + riskLoss,
  };
}

export function simulatePeriod(p: RiskParams, rng: Rng): DayResult[] {
  return Array.from({ length: p.days }, (_, i) => simulateDay(p, i + 1, rng));
}

export interface PeriodSummary {
  days: number;
  rawDays: number;
  failures: number;
  failureDays: number;
  downtime: number;
  planned: number;
  produced: number;
  defects: number;
  reworked: number;
  scrapped: number;
  good: number;
  delayedDays: number;
  productionCost: number;
  repairCost: number;
  reworkCost: number;
  scrapCost: number;
  downtimeCost: number;
  riskLoss: number;
  totalCost: number;
  /** 观察到的缺陷率 */
  defectRate: number;
  /** 原材料异常日 / 正常日 各自的缺陷率（条件频率） */
  defectRateRaw: number;
  defectRateNormal: number;
  /** 最大单日风险损失 */
  maxDailyLoss: number;
}

export function summarize(p: RiskParams, rows: readonly DayResult[]): PeriodSummary {
  const sum = (f: (r: DayResult) => number) => rows.reduce((s, r) => s + f(r), 0);
  const raw = rows.filter((r) => r.rawAbnormal);
  const normal = rows.filter((r) => !r.rawAbnormal);
  const rate = (rs: readonly DayResult[]) => {
    const prod = rs.reduce((s, r) => s + r.produced, 0);
    return prod > 0 ? rs.reduce((s, r) => s + r.defects, 0) / prod : Number.NaN;
  };
  const produced = sum((r) => r.produced);
  return {
    days: rows.length,
    rawDays: raw.length,
    failures: sum((r) => r.failures),
    failureDays: rows.filter((r) => r.failures > 0).length,
    downtime: sum((r) => r.downtime),
    planned: p.unitsPerDay * rows.length,
    produced,
    defects: sum((r) => r.defects),
    reworked: sum((r) => r.reworked),
    scrapped: sum((r) => r.scrapped),
    good: sum((r) => r.good),
    delayedDays: rows.filter((r) => r.delayed).length,
    productionCost: sum((r) => r.productionCost),
    repairCost: sum((r) => r.repairCost),
    reworkCost: sum((r) => r.reworkCost),
    scrapCost: sum((r) => r.scrapCost),
    downtimeCost: sum((r) => r.downtimeCost),
    riskLoss: sum((r) => r.riskLoss),
    totalCost: sum((r) => r.totalCost),
    defectRate: produced > 0 ? sum((r) => r.defects) / produced : Number.NaN,
    defectRateRaw: rate(raw),
    defectRateNormal: rate(normal),
    maxDailyLoss: rows.reduce((m, r) => Math.max(m, r.riskLoss), 0),
  };
}

export interface RiskTheory {
  /** 一天内至少一次故障的概率 1 − (1 − pFail)^H */
  pFailureDay: number;
  expFailures: number;
  /** E[min(故障次数 × 维修小时, H)]，按二项分布逐项求和 */
  expDowntime: number;
  /** 全概率公式：平均缺陷概率 */
  pDefectAvg: number;
  expProduced: number;
  expDefects: number;
  expReworked: number;
  expScrapped: number;
  /** 单件缺陷品最终报废的概率 (1 − r) + r·s */
  pScrapGivenDefect: number;
  expRepairCost: number;
  expReworkCost: number;
  expScrapCost: number;
  expDowntimeCost: number;
  /** 每天平均风险损失 */
  expDailyRiskLoss: number;
  /** 一天内至少发生一种风险事件（原材料异常或设备故障）的概率 */
  pAnyEventDay: number;
  /** 错误做法：把两种概率直接相加 */
  naiveSum: number;
}

export function riskTheory(p: RiskParams): RiskTheory {
  const H = p.hoursPerDay;
  let expDowntime = 0;
  for (let k = 0; k <= H; k += 1) expDowntime += binomialPmf(k, H, p.pFail) * Math.min(H, k * p.repairHours);
  const expFailures = H * p.pFail;
  const pFailureDay = 1 - (1 - p.pFail) ** H;
  const pDefectAvg = p.pRaw * defectProbability(p, true) + (1 - p.pRaw) * defectProbability(p, false);
  const expProduced = p.unitsPerDay * (1 - expDowntime / H);
  const expDefects = expProduced * pDefectAvg;
  const expReworked = expDefects * p.pRework;
  const pScrapGivenDefect = 1 - p.pRework + p.pRework * p.pScrapAfterRework;
  const expScrapped = expDefects * pScrapGivenDefect;
  const expRepairCost = expFailures * p.repairCost;
  const expReworkCost = expReworked * p.reworkCost;
  const expScrapCost = expScrapped * p.scrapLoss;
  const expDowntimeCost = expDowntime * p.downtimeLossPerHour;
  return {
    pFailureDay,
    expFailures,
    expDowntime,
    pDefectAvg,
    expProduced,
    expDefects,
    expReworked,
    expScrapped,
    pScrapGivenDefect,
    expRepairCost,
    expReworkCost,
    expScrapCost,
    expDowntimeCost,
    expDailyRiskLoss: expRepairCost + expReworkCost + expScrapCost + expDowntimeCost,
    pAnyEventDay: 1 - (1 - p.pRaw) * (1 - pFailureDay),
    naiveSum: p.pRaw + pFailureDay,
  };
}

/** 重复模拟整个生产周期 R 次，返回每次的总风险损失 */
export function repeatPeriods(p: RiskParams, reps: number, rng: Rng): number[] {
  const out: number[] = [];
  for (let r = 0; r < reps; r += 1) {
    let loss = 0;
    for (let d = 1; d <= p.days; d += 1) loss += simulateDay(p, d, rng).riskLoss;
    out.push(loss);
  }
  return out;
}

/** 样本分位数（线性插值） */
export function quantile(values: readonly number[], q: number): number {
  if (values.length === 0) return Number.NaN;
  const s = [...values].sort((a, b) => a - b);
  const pos = (s.length - 1) * Math.min(1, Math.max(0, q));
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export function histogram(values: readonly number[], bins: number): { x0: number; x1: number; mid: number; count: number }[] {
  if (values.length === 0) return [];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const width = hi > lo ? (hi - lo) / bins : 1;
  const out = Array.from({ length: bins }, (_, i) => ({ x0: lo + i * width, x1: lo + (i + 1) * width, mid: lo + (i + 0.5) * width, count: 0 }));
  values.forEach((v) => {
    const i = Math.min(bins - 1, Math.floor((v - lo) / width));
    out[i].count += 1;
  });
  return out;
}

export const DAY_CSV_HEADERS = [
  "天",
  "原材料异常",
  "故障次数",
  "停机小时",
  "实际产量",
  "缺陷数",
  "返工数",
  "报废数",
  "合格数",
  "是否延迟",
  "维修成本",
  "返工成本",
  "报废损失",
  "停机损失",
  "风险损失合计",
  "总成本",
];

export function dayRowsToCsv(rows: readonly DayResult[]): (string | number)[][] {
  return rows.map((r) => [
    r.day,
    r.rawAbnormal ? 1 : 0,
    r.failures,
    r.downtime,
    r.produced,
    r.defects,
    r.reworked,
    r.scrapped,
    r.good,
    r.delayed ? 1 : 0,
    r.repairCost,
    r.reworkCost,
    r.scrapCost,
    r.downtimeCost,
    r.riskLoss,
    r.totalCost,
  ]);
}
