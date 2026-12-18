/**
 * 第 96 课：贝叶斯推断（产品检测）。
 * 状态 F = 产品真正故障，N = 产品正常；检测结果 + = 报警（异常），− = 未报警。
 *
 * 连续证据：第 1 次检测之后的每一次检测，
 *   以概率 c 只是“重复”第 1 次的结果（同一设备、同一缺陷的重复测量，没有新信息），
 *   以概率 1 − c 是一次给定真实状态下条件独立的新检测。
 * c = 0 就是“条件独立”假设；c = 1 表示后续检测完全不提供新信息。
 */
import type { Rng } from "../../phase14/utils/random";

export interface TestParams {
  /** 先验故障率 P(F) */
  prior: number;
  /** 灵敏度 P(+|F) */
  sensitivity: number;
  /** 误报率 P(+|N) */
  falsePositive: number;
}

export type TestResult = "positive" | "negative";

export const DEFAULT_TEST: TestParams = { prior: 0.2, sensitivity: 0.85, falsePositive: 0.1 };

export const RESULT_LABEL: Record<TestResult, string> = { positive: "异常（报警）", negative: "正常（未报警）" };

const inUnit = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1;

export function validateTestParams(p: TestParams): string[] {
  const errors: string[] = [];
  if (!inUnit(p.prior)) errors.push("先验故障率必须在 0～1 之间");
  if (!inUnit(p.sensitivity)) errors.push("检测灵敏度必须在 0～1 之间");
  if (!inUnit(p.falsePositive)) errors.push("误报率必须在 0～1 之间");
  return errors;
}

/** 给定真实状态，单次检测得到某结果的概率（似然） */
export function likelihood(p: TestParams, faulty: boolean, result: TestResult): number {
  const pos = faulty ? p.sensitivity : p.falsePositive;
  return result === "positive" ? pos : 1 - pos;
}

export interface BayesBreakdown {
  prior: number;
  /** P(结果|F) */
  likFault: number;
  /** P(结果|N) */
  likNormal: number;
  /** P(F ∩ 结果) */
  jointFault: number;
  /** P(N ∩ 结果) */
  jointNormal: number;
  /** 证据概率 P(结果) = 全概率公式 */
  evidence: number;
  /** 后验 P(F|结果)；证据概率为 0 时为 NaN */
  posterior: number;
  /** 四格联合概率 */
  table: { faultPos: number; faultNeg: number; normalPos: number; normalNeg: number };
  /** 检测判断正确的概率 P(F∩+) + P(N∩−) */
  accuracy: number;
  /** 正确检出：P(F∩+) */
  truePositive: number;
  /** 误报：P(N∩+) */
  falseAlarm: number;
  /** 报警中误报所占比例 P(N|+) */
  falseAlarmShare: number;
  /** 似然比 P(结果|F)/P(结果|N) */
  likelihoodRatio: number;
}

export function bayesUpdate(p: TestParams, result: TestResult): BayesBreakdown {
  const likFault = likelihood(p, true, result);
  const likNormal = likelihood(p, false, result);
  const jointFault = p.prior * likFault;
  const jointNormal = (1 - p.prior) * likNormal;
  const evidence = jointFault + jointNormal;
  const table = {
    faultPos: p.prior * p.sensitivity,
    faultNeg: p.prior * (1 - p.sensitivity),
    normalPos: (1 - p.prior) * p.falsePositive,
    normalNeg: (1 - p.prior) * (1 - p.falsePositive),
  };
  const pPos = table.faultPos + table.normalPos;
  return {
    prior: p.prior,
    likFault,
    likNormal,
    jointFault,
    jointNormal,
    evidence,
    posterior: evidence > 0 ? jointFault / evidence : Number.NaN,
    table,
    accuracy: table.faultPos + table.normalNeg,
    truePositive: table.faultPos,
    falseAlarm: table.normalPos,
    falseAlarmShare: pPos > 0 ? table.normalPos / pPos : Number.NaN,
    likelihoodRatio: likNormal > 0 ? likFault / likNormal : Number.POSITIVE_INFINITY,
  };
}

export function posteriorOf(p: TestParams, result: TestResult): number {
  return bayesUpdate(p, result).posterior;
}

/** 给定真实状态，一串检测结果的似然（含重复测量相关系数 c） */
export function sequenceLikelihood(p: TestParams, faulty: boolean, results: readonly TestResult[], dependence: number): number {
  if (results.length === 0) return 1;
  const first = results[0];
  let L = likelihood(p, faulty, first);
  for (let i = 1; i < results.length; i += 1) {
    L *= dependence * (results[i] === first ? 1 : 0) + (1 - dependence) * likelihood(p, faulty, results[i]);
  }
  return L;
}

export interface SequenceStep {
  /** 已使用的检测次数 */
  n: number;
  result: TestResult | null;
  /** 按当前依赖模型得到的后验 */
  posterior: number;
  /** 错误地假设条件独立得到的后验（对照） */
  naive: number;
}

/**
 * 逐次更新。dependence = 0 时两条曲线相同。
 * 某一步在当前模型下不可能出现（证据概率为 0）时，后验为 NaN。
 */
export function sequentialPosterior(p: TestParams, results: readonly TestResult[], dependence: number): SequenceStep[] {
  const steps: SequenceStep[] = [{ n: 0, result: null, posterior: p.prior, naive: p.prior }];
  for (let k = 1; k <= results.length; k += 1) {
    const prefix = results.slice(0, k);
    const post = (c: number) => {
      const a = p.prior * sequenceLikelihood(p, true, prefix, c);
      const b = (1 - p.prior) * sequenceLikelihood(p, false, prefix, c);
      return a + b > 0 ? a / (a + b) : Number.NaN;
    };
    steps.push({ n: k, result: results[k - 1], posterior: post(dependence), naive: post(0) });
  }
  return steps;
}

/** 按依赖模型生成一个产品及其 n 次检测结果 */
export function simulateInspections(p: TestParams, n: number, dependence: number, rng: Rng): { faulty: boolean; results: TestResult[] } {
  const faulty = rng() < p.prior;
  const draw = (): TestResult => (rng() < (faulty ? p.sensitivity : p.falsePositive) ? "positive" : "negative");
  const results: TestResult[] = [];
  for (let i = 0; i < n; i += 1) {
    if (i > 0 && rng() < dependence) results.push(results[0]);
    else results.push(draw());
  }
  return { faulty, results };
}

/** 后验随先验变化的曲线（横轴先验 0～1） */
export function posteriorVsPrior(p: TestParams, points = 101): { prior: number; pos: number; neg: number }[] {
  return Array.from({ length: points }, (_, i) => {
    const prior = i / (points - 1);
    const q = { ...p, prior };
    return { prior, pos: posteriorOf(q, "positive"), neg: posteriorOf(q, "negative") };
  });
}
