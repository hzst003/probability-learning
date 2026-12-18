/**
 * 第 100 课：真实生产数据概率分析。
 * 每条记录 = 某一天、某条生产线、某个班次的生产汇总。
 * 分析流程：数据检查 → 描述统计 → 概率估计与区间 → 条件概率 → 分布检验（泊松 / 二项）
 * → 贝叶斯比较 → 风险预测 → 自动结论。全部在浏览器本地计算。
 */
import { lnGamma, normalQuantile } from "../../phase15/utils/distributions";
import { createRng, standardNormal, type Rng } from "../../phase14/utils/random";
import { poissonPmf } from "../../phase18/utils/poisson-process";
import { csvLines, splitCsvLine } from "./csv";

export interface ProductionRecord {
  date: string;
  line: string;
  shift: string;
  /** 产量（件） */
  output: number;
  /** 不良品数（件） */
  defects: number;
  /** 停机时长（小时） */
  downtime: number;
  /** 设备故障次数 */
  failures: number;
}

export const RECORD_HEADERS = ["日期", "生产线", "班次", "产量", "不良数", "停机小时", "故障次数"];

const HEADER_ALIASES: Record<keyof ProductionRecord, string[]> = {
  date: ["日期", "date", "day"],
  line: ["生产线", "产线", "line"],
  shift: ["班次", "shift"],
  output: ["产量", "output", "units", "生产数量"],
  defects: ["不良数", "不良品数", "缺陷数", "defects", "defect"],
  downtime: ["停机小时", "停机时长", "downtime"],
  failures: ["故障次数", "failures", "failure"],
};

export function validateRecord(r: ProductionRecord): string | null {
  if (!r.date) return "日期为空";
  if (!r.line) return "生产线为空";
  if (!Number.isInteger(r.output) || r.output <= 0) return "产量必须是正整数";
  if (!Number.isInteger(r.defects) || r.defects < 0) return "不良数必须是非负整数";
  if (r.defects > r.output) return "不良数大于产量";
  if (!Number.isFinite(r.downtime) || r.downtime < 0) return "停机小时不能为负";
  if (!Number.isInteger(r.failures) || r.failures < 0) return "故障次数必须是非负整数";
  return null;
}

export interface ParsedProduction {
  records: ProductionRecord[];
  errors: string[];
}

/** 解析 CSV。第一行为表头时按列名识别（支持中英文），否则按默认列顺序 */
export function parseProductionCsv(text: string): ParsedProduction {
  const lines = csvLines(text).map(splitCsvLine);
  const errors: string[] = [];
  const records: ProductionRecord[] = [];
  if (lines.length === 0) return { records, errors: ["文件为空"] };
  const keys = Object.keys(HEADER_ALIASES) as (keyof ProductionRecord)[];
  let index: Record<keyof ProductionRecord, number> = { date: 0, line: 1, shift: 2, output: 3, defects: 4, downtime: 5, failures: 6 };
  let start = 0;
  const head = lines[0].map((c) => c.toLowerCase());
  if (!Number.isFinite(Number(lines[0][3]))) {
    start = 1;
    const found = Object.fromEntries(keys.map((k) => [k, head.findIndex((h) => HEADER_ALIASES[k].includes(h))])) as Record<keyof ProductionRecord, number>;
    const missing = keys.filter((k) => found[k] < 0 && k !== "shift" && k !== "downtime" && k !== "failures");
    if (missing.length > 0) return { records, errors: [`表头缺少必需的列：${missing.map((k) => HEADER_ALIASES[k][0]).join("、")}`] };
    index = found;
  }
  for (let i = start; i < lines.length; i += 1) {
    const c = lines[i];
    const get = (k: keyof ProductionRecord) => (index[k] >= 0 ? (c[index[k]] ?? "") : "");
    const num = (k: keyof ProductionRecord) => (get(k) === "" && (k === "downtime" || k === "failures") ? 0 : Number(get(k)));
    const rec: ProductionRecord = {
      date: get("date"),
      line: get("line"),
      shift: get("shift") || "全天",
      output: num("output"),
      defects: num("defects"),
      downtime: num("downtime"),
      failures: num("failures"),
    };
    const err = validateRecord(rec);
    if (err) errors.push(`第 ${i + 1} 行：${err}`);
    else records.push(rec);
  }
  return { records, errors };
}

export function recordsToRows(records: readonly ProductionRecord[]): (string | number)[][] {
  return records.map((r) => [r.date, r.line, r.shift, r.output, r.defects, r.downtime, r.failures]);
}

/** 示例数据：2 条生产线 × 2 个班次 × 60 天。B 线不良率更高，夜班故障更多（模拟数据，规则写在课文中） */
export function sampleProductionData(seed = 2026, days = 60): ProductionRecord[] {
  const rng = createRng(seed);
  const lines = [
    { line: "A线", p: 0.015 },
    { line: "B线", p: 0.024 },
  ];
  const shifts = [
    { shift: "白班", lambda: 0.25 },
    { shift: "夜班", lambda: 0.55 },
  ];
  const out: ProductionRecord[] = [];
  const start = Date.UTC(2026, 8, 1);
  for (let d = 0; d < days; d += 1) {
    const date = new Date(start + d * 86400000).toISOString().slice(0, 10);
    lines.forEach((L) => {
      shifts.forEach((S) => {
        let failures = 0;
        let acc = -Math.log(1 - rng());
        while (acc < S.lambda) {
          failures += 1;
          acc += -Math.log(1 - rng());
        }
        const downtime = Math.round(failures * (1 + rng() * 2) * 10) / 10;
        const output = Math.max(1, Math.round(500 * (1 - downtime / 8) + standardNormal(rng) * 15));
        const p = L.p * (failures > 0 ? 1.4 : 1);
        let defects = 0;
        for (let k = 0; k < output; k += 1) if (rng() < p) defects += 1;
        out.push({ date, line: L.line, shift: S.shift, output, defects, downtime, failures });
      });
    });
  }
  return out;
}

/* ---------------- 估计与区间 ---------------- */

export interface Proportion {
  successes: number;
  trials: number;
  p: number;
  /** Wilson 95% 区间 */
  lower: number;
  upper: number;
}

export function wilson(successes: number, trials: number, level = 0.95): Proportion {
  if (trials <= 0) return { successes, trials, p: Number.NaN, lower: Number.NaN, upper: Number.NaN };
  const z = normalQuantile(1 - (1 - level) / 2);
  const p = successes / trials;
  const denom = 1 + (z * z) / trials;
  const center = (p + (z * z) / (2 * trials)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / trials + (z * z) / (4 * trials * trials))) / denom;
  return {
    successes,
    trials,
    p,
    lower: successes <= 0 ? 0 : Math.max(0, center - half),
    upper: successes >= trials ? 1 : Math.min(1, center + half),
  };
}

export type GroupKey = "line" | "shift";

export interface GroupStat {
  key: string;
  records: number;
  output: number;
  defects: number;
  defect: Proportion;
  failures: number;
  /** 每条记录（每班）平均故障次数 λ̂ */
  failureRate: number;
  /** 有故障的班次比例 */
  failureShift: Proportion;
  downtime: number;
}

export function groupStats(records: readonly ProductionRecord[], key: GroupKey | null): GroupStat[] {
  const groups = new Map<string, ProductionRecord[]>();
  records.forEach((r) => {
    const k = key ? r[key] : "全部";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  });
  return [...groups.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "zh"))
    .map(([k, rs]) => {
      const output = rs.reduce((s, r) => s + r.output, 0);
      const defects = rs.reduce((s, r) => s + r.defects, 0);
      const failures = rs.reduce((s, r) => s + r.failures, 0);
      return {
        key: k,
        records: rs.length,
        output,
        defects,
        defect: wilson(defects, output),
        failures,
        failureRate: failures / rs.length,
        failureShift: wilson(rs.filter((r) => r.failures > 0).length, rs.length),
        downtime: rs.reduce((s, r) => s + r.downtime, 0),
      };
    });
}

/** 条件概率：P(高不良班次 | 有故障) 与 P(高不良班次 | 无故障) */
export function conditionalHighDefect(records: readonly ProductionRecord[], threshold: number) {
  const high = (r: ProductionRecord) => r.defects / r.output > threshold;
  const withF = records.filter((r) => r.failures > 0);
  const noF = records.filter((r) => r.failures === 0);
  const pHigh = records.length ? records.filter(high).length / records.length : Number.NaN;
  const pF = records.length ? withF.length / records.length : Number.NaN;
  const pHighGivenF = withF.length ? withF.filter(high).length / withF.length : Number.NaN;
  const pHighGivenNoF = noF.length ? noF.filter(high).length / noF.length : Number.NaN;
  const both = records.filter((r) => high(r) && r.failures > 0).length;
  return {
    total: records.length,
    nF: withF.length,
    nNoF: noF.length,
    nHigh: records.filter(high).length,
    nBoth: both,
    pHigh,
    pF,
    pHighGivenF,
    pHighGivenNoF,
    /** 贝叶斯反推：P(有故障 | 高不良) */
    pFGivenHigh: records.filter(high).length ? both / records.filter(high).length : Number.NaN,
  };
}

/* ---------------- 分布检验 ---------------- */

export interface PoissonCheck {
  lambda: number;
  mean: number;
  variance: number;
  /** 离散指数 方差/均值，接近 1 支持泊松 */
  dispersion: number;
  rows: { k: string; observed: number; expected: number }[];
}

export function poissonCheck(counts: readonly number[]): PoissonCheck {
  const n = counts.length;
  const mean = n ? counts.reduce((a, b) => a + b, 0) / n : Number.NaN;
  const variance = n > 1 ? counts.reduce((s, c) => s + (c - mean) ** 2, 0) / (n - 1) : Number.NaN;
  const maxK = Math.max(3, ...counts);
  const top = Math.min(maxK, 6);
  const rows: PoissonCheck["rows"] = [];
  let cum = 0;
  for (let k = 0; k < top; k += 1) {
    const p = poissonPmf(k, mean);
    cum += p;
    rows.push({ k: String(k), observed: counts.filter((c) => c === k).length, expected: n * p });
  }
  rows.push({ k: `≥${top}`, observed: counts.filter((c) => c >= top).length, expected: n * Math.max(0, 1 - cum) });
  return { lambda: mean, mean, variance, dispersion: mean > 0 ? variance / mean : Number.NaN, rows };
}

/**
 * 二项离散度：Σ(xᵢ − nᵢp̂)² / (nᵢp̂(1 − p̂)) / (m − 1)。
 * 如果所有记录的不良率都相同（常数 p 的二项分布），该值应接近 1；明显大于 1 说明不良率在记录之间有波动。
 */
export function binomialDispersion(records: readonly ProductionRecord[]): number {
  const out = records.reduce((s, r) => s + r.output, 0);
  const p = out ? records.reduce((s, r) => s + r.defects, 0) / out : Number.NaN;
  if (!(p > 0 && p < 1) || records.length < 2) return Number.NaN;
  const chi = records.reduce((s, r) => s + (r.defects - r.output * p) ** 2 / (r.output * p * (1 - p)), 0);
  return chi / (records.length - 1);
}

/* ---------------- 贝叶斯比较 ---------------- */

/** Marsaglia–Tsang 伽马抽样（形状 a，尺度 1） */
export function sampleGamma(a: number, rng: Rng): number {
  if (a < 1) return sampleGamma(a + 1, rng) * rng() ** (1 / a);
  const d = a - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number;
    let v: number;
    do {
      x = standardNormal(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x ** 4) return d * v;
    if (Math.log(Math.max(u, 1e-300)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

export function sampleBeta(a: number, b: number, rng: Rng): number {
  const x = sampleGamma(a, rng);
  const y = sampleGamma(b, rng);
  return x / (x + y);
}

/** 不良率的 Beta(1,1) 均匀先验 → 后验 Beta(1 + 不良, 1 + 良品)；用蒙特卡洛估计 P(p_B > p_A) */
export function probGreater(a: { defects: number; output: number }, b: { defects: number; output: number }, draws: number, seed: number): number {
  const rng = createRng(seed);
  let win = 0;
  for (let i = 0; i < draws; i += 1) {
    const pa = sampleBeta(1 + a.defects, 1 + a.output - a.defects, rng);
    const pb = sampleBeta(1 + b.defects, 1 + b.output - b.defects, rng);
    if (pb > pa) win += 1;
  }
  return win / draws;
}

export function betaPdf(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0;
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + lnGamma(a + b) - lnGamma(a) - lnGamma(b));
}

/* ---------------- 风险预测 ---------------- */

export function poissonTail(k: number, m: number): number {
  let c = 0;
  for (let i = 0; i < k; i += 1) c += poissonPmf(i, m);
  return Math.max(0, 1 - c);
}

/** 未来 N 个班次的不良品总数：均值 N·n̄·p̂，正态近似 95% 预测范围（考虑 p 的估计误差） */
export function defectForecast(p: number, trialsObserved: number, futureUnits: number) {
  const mean = futureUnits * p;
  const varProcess = futureUnits * p * (1 - p);
  const varEstimate = futureUnits * futureUnits * ((p * (1 - p)) / trialsObserved);
  const sd = Math.sqrt(varProcess + varEstimate);
  return { mean, sd, lower: Math.max(0, mean - 1.96 * sd), upper: mean + 1.96 * sd };
}

export const SUMMARY_HEADERS = ["分组", "记录数", "产量", "不良数", "不良率", "不良率95%下限", "不良率95%上限", "故障次数", "平均每班故障", "有故障班次比例", "停机小时"];

export function groupStatsToRows(stats: readonly GroupStat[]): (string | number)[][] {
  const f = (v: number) => (Number.isFinite(v) ? Number(v.toFixed(6)) : "");
  return stats.map((g) => [g.key, g.records, g.output, g.defects, f(g.defect.p), f(g.defect.lower), f(g.defect.upper), g.failures, f(g.failureRate), f(g.failureShift.p), f(g.downtime)]);
}
