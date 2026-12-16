/**
 * 第 16—20 课使用的概率计算函数。
 * 全部是纯函数：页面交互、图形和验证脚本（scripts/verify-phase03.mjs）共用同一套公式。
 * 约定：概率用 0—1 之间的小数表示；条件事件概率为 0 时，条件概率无意义，函数返回 null。
 */

/** 判断两个小数是否相等（容忍浮点误差） */
export const EPSILON = 1e-9;

export function approxEqual(a: number, b: number, eps: number = EPSILON): boolean {
  return Math.abs(a - b) <= eps;
}

export function isProbability(x: number): boolean {
  return Number.isFinite(x) && x >= -EPSILON && x <= 1 + EPSILON;
}

/** 把小数格式化为固定位数（去掉多余的 0） */
export function formatProb(x: number, digits: number = 4): string {
  if (!Number.isFinite(x)) return "—";
  const fixed = x.toFixed(digits);
  return fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed;
}

export function formatPercent(x: number, digits: number = 2): string {
  if (!Number.isFinite(x)) return "—";
  return `${formatProb(x * 100, digits)}%`;
}

// ---------------------------------------------------------------------------
// 第 16 课：条件概率
// ---------------------------------------------------------------------------

/** P(A|B) = P(A∩B) / P(B)，要求 P(B) > 0 */
export function conditionalProbability(pAB: number, pB: number): number | null {
  if (!(pB > 0)) return null;
  return pAB / pB;
}

/** 四格表（列联表）：2×2 的计数 */
export interface ContingencyTable {
  /** 同时发生 A 与 B */
  ab: number;
  /** 只有 A，没有 B */
  aNotB: number;
  /** 只有 B，没有 A */
  notAB: number;
  /** A、B 都没有发生 */
  notANotB: number;
}

export interface ContingencySummary {
  total: number;
  nA: number;
  nB: number;
  pA: number;
  pB: number;
  pAB: number;
  /** P(A|B)：已知 B 发生时 A 的概率 */
  pAGivenB: number | null;
  /** P(B|A)：已知 A 发生时 B 的概率 */
  pBGivenA: number | null;
}

export function summarizeContingency(t: ContingencyTable): ContingencySummary {
  const total = t.ab + t.aNotB + t.notAB + t.notANotB;
  const nA = t.ab + t.aNotB;
  const nB = t.ab + t.notAB;
  const pA = total > 0 ? nA / total : 0;
  const pB = total > 0 ? nB / total : 0;
  const pAB = total > 0 ? t.ab / total : 0;
  return {
    total,
    nA,
    nB,
    pA,
    pB,
    pAB,
    pAGivenB: conditionalProbability(pAB, pB),
    pBGivenA: conditionalProbability(pAB, pA),
  };
}

/** 第 16 课案例数据：1000 个电子元件。A = 存在焊接问题，B = 出现故障 */
export const LESSON16_TABLE: ContingencyTable = {
  ab: 60,
  aNotB: 20,
  notAB: 40,
  notANotB: 880,
};

// ---------------------------------------------------------------------------
// 第 17 课：乘法公式与连续抽取
// ---------------------------------------------------------------------------

/** P(A∩B) = P(A) × P(B|A) */
export function multiplicationRule(pA: number, pBGivenA: number): number {
  return pA * pBGivenA;
}

export interface DrawStep {
  /** 抽这一次之前，批次里还剩多少件 */
  remainingTotal: number;
  /** 抽这一次之前，批次里还剩多少件不合格品 */
  remainingDefective: number;
  /** 这一次抽到不合格品的概率（前面几次都是不合格品的前提下） */
  probability: number;
}

export interface DrawAllDefective {
  steps: DrawStep[];
  /** 连续 k 次都抽到不合格品的概率 */
  joint: number;
}

/**
 * 从 total 件产品（其中 defective 件不合格）里连续抽 draws 件，
 * 计算“每次都抽到不合格品”的概率。
 * replace = true：有放回，每次都是 defective/total；
 * replace = false：无放回，每抽走一件不合格品，总数和不合格数各减 1。
 */
export function allDefectiveDraws(
  total: number,
  defective: number,
  draws: number,
  replace: boolean,
): DrawAllDefective {
  const steps: DrawStep[] = [];
  let joint = 1;
  for (let i = 0; i < draws; i += 1) {
    const remainingTotal = replace ? total : total - i;
    const remainingDefective = replace ? defective : Math.max(0, defective - i);
    const probability =
      remainingTotal > 0 && remainingDefective > 0
        ? remainingDefective / remainingTotal
        : 0;
    steps.push({ remainingTotal, remainingDefective, probability });
    joint *= probability;
  }
  return { steps, joint };
}

export interface TwoDrawTree {
  /** 第 1 次抽到不合格 / 合格 */
  firstBad: number;
  firstGood: number;
  /** 第 2 次在“第 1 次抽到不合格”之后抽到不合格 / 合格 */
  secondBadAfterBad: number;
  secondGoodAfterBad: number;
  /** 第 2 次在“第 1 次抽到合格”之后抽到不合格 / 合格 */
  secondBadAfterGood: number;
  secondGoodAfterGood: number;
  /** 四条路径的联合概率 */
  badBad: number;
  badGood: number;
  goodBad: number;
  goodGood: number;
}

/** 两次连续抽取的完整概率树。要求 0 < defective < total（无放回时 total ≥ 2）。 */
export function twoDrawTree(
  total: number,
  defective: number,
  replace: boolean,
): TwoDrawTree {
  const good = total - defective;
  const firstBad = defective / total;
  const firstGood = good / total;
  const nextTotal = replace ? total : total - 1;
  const badAfterBad = replace ? defective : defective - 1;
  // 第 1 次抽走的是不合格品，所以无论是否放回，合格品数量都不变
  const goodAfterBad = good;
  const badAfterGood = defective;
  const goodAfterGood = replace ? good : good - 1;
  const secondBadAfterBad = badAfterBad / nextTotal;
  const secondGoodAfterBad = goodAfterBad / nextTotal;
  const secondBadAfterGood = badAfterGood / nextTotal;
  const secondGoodAfterGood = goodAfterGood / nextTotal;
  return {
    firstBad,
    firstGood,
    secondBadAfterBad,
    secondGoodAfterBad,
    secondBadAfterGood,
    secondGoodAfterGood,
    badBad: firstBad * secondBadAfterBad,
    badGood: firstBad * secondGoodAfterBad,
    goodBad: firstGood * secondBadAfterGood,
    goodGood: firstGood * secondGoodAfterGood,
  };
}

/** 连续抽 draws 件“全部合格”的概率 */
export function allGoodDraws(
  total: number,
  defective: number,
  draws: number,
  replace: boolean,
): number {
  let joint = 1;
  const good = total - defective;
  for (let i = 0; i < draws; i += 1) {
    const remainingTotal = replace ? total : total - i;
    const remainingGood = replace ? good : good - i;
    joint *= remainingTotal > 0 && remainingGood > 0 ? remainingGood / remainingTotal : 0;
  }
  return joint;
}

// ---------------------------------------------------------------------------
// 第 18 课：全概率公式
// ---------------------------------------------------------------------------

export interface ProductionLine {
  name: string;
  /** 占总产量的比例 P(Aᵢ)，0—1 */
  share: number;
  /** 该生产线的不合格率 P(B|Aᵢ)，0—1 */
  rate: number;
}

export interface TotalProbabilityResult {
  /** 各生产线占比之和（完备事件组要求等于 1） */
  shareSum: number;
  /** 占比之和是否为 1，且每个概率都在 0—1 之间 */
  valid: boolean;
  /** P(Aᵢ ∩ B) = P(Aᵢ) P(B|Aᵢ) */
  contributions: number[];
  /** P(B) = Σ P(Aᵢ) P(B|Aᵢ) */
  total: number;
}

export function totalProbability(lines: ProductionLine[]): TotalProbabilityResult {
  const shareSum = lines.reduce((acc, line) => acc + line.share, 0);
  const contributions = lines.map((line) => line.share * line.rate);
  const total = contributions.reduce((acc, value) => acc + value, 0);
  const valid =
    approxEqual(shareSum, 1, 1e-9) &&
    lines.every((line) => isProbability(line.share) && isProbability(line.rate));
  return { shareSum, valid, contributions, total };
}

/** 第 18 课案例：三条生产线 */
export const LESSON18_LINES: ProductionLine[] = [
  { name: "A 线", share: 0.5, rate: 0.02 },
  { name: "B 线", share: 0.3, rate: 0.03 },
  { name: "C 线", share: 0.2, rate: 0.05 },
];

// ---------------------------------------------------------------------------
// 第 19 课：贝叶斯公式
// ---------------------------------------------------------------------------

export interface BayesInput {
  /** 先验概率 P(A)：产品真实不合格率 */
  prior: number;
  /** 似然 P(+|A)：不合格品被检测为阳性的概率（灵敏度） */
  sensitivity: number;
  /** 似然 P(+|Aᶜ)：合格品被误判为阳性的概率（误报率） */
  falsePositive: number;
}

export interface BayesResult {
  /** P(A∩+)：不合格且阳性（真阳性） */
  truePositive: number;
  /** P(Aᶜ∩+)：合格但阳性（误报） */
  falsePositiveJoint: number;
  /** P(A∩−)：不合格但阴性（漏检） */
  falseNegative: number;
  /** P(Aᶜ∩−)：合格且阴性 */
  trueNegative: number;
  /** P(+) = P(+|A)P(A) + P(+|Aᶜ)P(Aᶜ) */
  pPositive: number;
  /** P(−) */
  pNegative: number;
  /** 后验概率 P(A|+)，若 P(+) = 0 则为 null */
  posterior: number | null;
  /** P(A|−)：检测阴性时仍然不合格的概率，若 P(−) = 0 则为 null */
  posteriorGivenNegative: number | null;
}

export function bayes(input: BayesInput): BayesResult {
  const { prior, sensitivity, falsePositive } = input;
  const truePositive = sensitivity * prior;
  const falsePositiveJoint = falsePositive * (1 - prior);
  const falseNegative = (1 - sensitivity) * prior;
  const trueNegative = (1 - falsePositive) * (1 - prior);
  const pPositive = truePositive + falsePositiveJoint;
  const pNegative = falseNegative + trueNegative;
  return {
    truePositive,
    falsePositiveJoint,
    falseNegative,
    trueNegative,
    pPositive,
    pNegative,
    posterior: pPositive > 0 ? truePositive / pPositive : null,
    posteriorGivenNegative: pNegative > 0 ? falseNegative / pNegative : null,
  };
}

export interface FrequencyTable {
  total: number;
  bad: number;
  good: number;
  truePositive: number;
  falseNegative: number;
  falsePositive: number;
  trueNegative: number;
  positives: number;
  negatives: number;
}

/**
 * 把概率换算成 total 个产品里的“件数”（四舍五入到整数，仅用于展示频数表）。
 * 注意：当参数使得件数不是整数时，频数表是近似值；整数是否精确由调用方说明。
 */
export function frequencyTable(total: number, input: BayesInput): FrequencyTable {
  const bad = Math.round(total * input.prior);
  const good = total - bad;
  const truePositive = Math.round(bad * input.sensitivity);
  const falseNegative = bad - truePositive;
  const falsePositive = Math.round(good * input.falsePositive);
  const trueNegative = good - falsePositive;
  return {
    total,
    bad,
    good,
    truePositive,
    falseNegative,
    falsePositive,
    trueNegative,
    positives: truePositive + falsePositive,
    negatives: falseNegative + trueNegative,
  };
}

// ---------------------------------------------------------------------------
// 第 20 课：独立事件
// ---------------------------------------------------------------------------

export interface IndependenceInput {
  pA: number;
  pB: number;
  /** P(A∩B) */
  pAB: number;
}

export interface IndependenceResult {
  /** P(A∩B) 的合法范围：max(0, P(A)+P(B)−1) ≤ P(A∩B) ≤ min(P(A), P(B)) */
  lowerBound: number;
  upperBound: number;
  /** 输入是否是合法的概率组合 */
  valid: boolean;
  /** P(A|B)，P(B) = 0 时为 null */
  pAGivenB: number | null;
  /** P(B|A)，P(A) = 0 时为 null */
  pBGivenA: number | null;
  /** 若独立，P(A∩B) 应该等于 P(A)P(B) */
  product: number;
  /** P(A∪B) = P(A) + P(B) − P(A∩B) */
  union: number;
  /** 是否满足 P(A|B) = P(A)（等价于 P(A∩B) = P(A)P(B)） */
  independent: boolean;
  /** A、B 是否互斥（P(A∩B) = 0） */
  mutuallyExclusive: boolean;
}

export function checkIndependence(input: IndependenceInput): IndependenceResult {
  const { pA, pB, pAB } = input;
  const lowerBound = Math.max(0, pA + pB - 1);
  const upperBound = Math.min(pA, pB);
  const valid =
    isProbability(pA) &&
    isProbability(pB) &&
    pAB >= lowerBound - EPSILON &&
    pAB <= upperBound + EPSILON;
  const product = pA * pB;
  return {
    lowerBound,
    upperBound,
    valid,
    pAGivenB: conditionalProbability(pAB, pB),
    pBGivenA: conditionalProbability(pAB, pA),
    product,
    union: pA + pB - pAB,
    independent: approxEqual(pAB, product, 1e-9),
    mutuallyExclusive: approxEqual(pAB, 0, 1e-12),
  };
}

/** 多个独立事件同时发生的概率：连乘 */
export function jointIndependent(probabilities: number[]): number {
  return probabilities.reduce((acc, p) => acc * p, 1);
}

/** 多个独立事件“至少发生一个”的概率：1 − Π(1 − pᵢ) */
export function atLeastOneIndependent(probabilities: number[]): number {
  return 1 - probabilities.reduce((acc, p) => acc * (1 - p), 1);
}

/**
 * 第 20 课反例：两台机器共用电源。
 * 约定（为了让计算清晰）：电源故障那天两台机器一定同时停机；
 * 电源正常的日子里，两台机器各自的偶发故障不会在同一天同时出现。
 * 因此 P(A∩B) = P(电源故障)。
 */
export function sharedPowerModel(
  pA: number,
  pB: number,
  pPowerFailure: number,
): IndependenceInput {
  return { pA, pB, pAB: pPowerFailure };
}

// ---------------------------------------------------------------------------
// 圆形面积重叠（用于画“面积与概率成比例”的韦恩图）
// ---------------------------------------------------------------------------

/** 半径 r1、r2、圆心距 d 的两个圆的重叠面积 */
export function circleOverlapArea(r1: number, r2: number, d: number): number {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const part1 = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const part2 = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  const part3 =
    0.5 *
    Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  return part1 + part2 - part3;
}

/** 二分求圆心距，使两圆重叠面积恰好等于 targetArea */
export function distanceForOverlap(r1: number, r2: number, targetArea: number): number {
  let low = Math.abs(r1 - r2);
  let high = r1 + r2;
  for (let i = 0; i < 80; i += 1) {
    const mid = (low + high) / 2;
    if (circleOverlapArea(r1, r2, mid) > targetArea) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return (low + high) / 2;
}
