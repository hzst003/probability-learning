/**
 * 第 30 课“概率分布选择器”的题库：真实生产场景 → 应选择的概率模型。
 * 判断依据只看四个问题：
 * ① 试验次数（抽样量）是固定的吗？ ② 每次试验是否独立、成功概率是否不变？
 * ③ 关心的是“成功次数”、“首次成功的等待次数”，还是“固定区间内的事件次数”？ ④ 是放回还是不放回？
 */

export type ModelId = "binomial" | "geometric" | "hypergeometric" | "poisson";

export const MODEL_IDS: ModelId[] = ["binomial", "geometric", "hypergeometric", "poisson"];

export interface ModelInfo {
  id: ModelId;
  name: string;
  notation: string;
  /** KaTeX 源码：概率公式 */
  formula: string;
  /** 一句话：这个模型回答什么问题 */
  asks: string;
}

export const MODELS: Record<ModelId, ModelInfo> = {
  binomial: {
    id: "binomial",
    name: "二项分布",
    notation: "X \\sim B(n,p)",
    formula: "P(X=k)=C_n^k\\,p^k(1-p)^{n-k}",
    asks: "固定做 n 次独立试验，成功了几次？",
  },
  geometric: {
    id: "geometric",
    name: "几何分布",
    notation: "X \\sim G(p)",
    formula: "P(X=k)=(1-p)^{k-1}p",
    asks: "不断重复独立试验，第几次才第一次成功？",
  },
  hypergeometric: {
    id: "hypergeometric",
    name: "超几何分布",
    notation: "X \\sim H(N,K,n)",
    formula: "P(X=k)=\\dfrac{C_K^k\\,C_{N-K}^{n-k}}{C_N^n}",
    asks: "从有限总体中不放回地抽 n 个，其中有几个目标？",
  },
  poisson: {
    id: "poisson",
    name: "泊松分布",
    notation: "X \\sim \\text{Poisson}(\\lambda)",
    formula: "P(X=k)=\\dfrac{e^{-\\lambda}\\lambda^k}{k!}",
    asks: "固定的时间（或空间）区间内，事件发生了几次？",
  },
};

export interface PickerScenario {
  id: string;
  /** 场景描述 */
  text: string;
  answer: ModelId;
  /** 为什么选这个模型 */
  reason: string;
  /** 判断时抓住的关键条件 */
  conditions: string[];
  /** 其他三个模型为什么不合适 */
  whyNot: Record<ModelId, string>;
}

export const PICKER_SCENARIOS: PickerScenario[] = [
  {
    id: "s1",
    text: "工厂生产 50 件产品，每件合格率都是 95%，各件是否合格互不影响。统计这 50 件中的合格数量。",
    answer: "binomial",
    reason: "检测件数固定为 50，每件独立且合格率不变，统计的是“成功（合格）次数”。",
    conditions: ["试验次数固定 n=50", "每次独立", "成功概率 p=0.95 不变", "关心成功次数"],
    whyNot: {
      binomial: "",
      geometric: "几何分布问的是“第几次才首次成功”，而本题检测件数固定，关心的是合格总数。",
      hypergeometric: "超几何分布要求不放回地从有限总体中抽取，各件不独立；本题每件产品独立、合格率不变。",
      poisson: "泊松分布统计的是固定时间区间内事件发生的次数，没有“固定 n 次试验”的结构。",
    },
  },
  {
    id: "s2",
    text: "质检员一直检测产品，直到第一次检测到合格产品才停止。统计他一共检测了多少次。",
    answer: "geometric",
    reason: "检测次数不固定，一旦出现第一次成功就停止，统计的是“首次成功的等待次数”。",
    conditions: ["试验次数不固定", "每次独立、成功概率相同", "第一次成功就停止", "关心首次成功的次数"],
    whyNot: {
      binomial: "二项分布需要固定的试验次数 n，并统计成功了几次；本题检测次数不固定，一直检测到首次成功才停止。",
      geometric: "",
      hypergeometric: "超几何是不放回抽样、抽样量固定；本题没有有限总体，也没有固定的抽样量。",
      poisson: "泊松统计固定区间内的事件数；本题统计的是等到首次成功的检测次数。",
    },
  },
  {
    id: "s3",
    text: "一批 200 件产品，质检员不放回地随机抽取 20 件，统计抽出的产品中不合格品的数量。",
    answer: "hypergeometric",
    reason: "总体有限（N=200），抽取后不放回，每次抽取后总体组成改变，各次不独立。",
    conditions: ["有限总体 N=200", "不放回抽样", "抽样量固定 n=20", "关心样本中的不合格品个数"],
    whyNot: {
      binomial: "二项分布要求各次独立、概率不变；不放回抽样每次抽取后概率都在变（只在 N 远大于 n 时才近似）。",
      geometric: "几何分布关心首次成功的等待次数，而本题抽样量固定为 20。",
      hypergeometric: "",
      poisson: "泊松分布针对固定区间内的事件次数，与有限总体的不放回抽样无关。",
    },
  },
  {
    id: "s4",
    text: "统计一台设备在一小时内发生的故障次数，平均每小时 2 次，故障随机、独立地发生。",
    answer: "poisson",
    reason: "统计的是固定时间区间（1 小时）内的事件次数，已知平均发生率 λ=2。",
    conditions: ["固定时间区间", "事件随机且相互独立发生", "平均发生率稳定（λ=2）", "关心事件次数"],
    whyNot: {
      binomial: "二项分布需要“n 次试验”，这里没有一个固定的试验次数，只有一段时间内平均发生率。",
      geometric: "几何分布关心首次成功的等待次数，不是固定时间内的事件数量。",
      hypergeometric: "没有有限总体，也没有不放回抽样。",
      poisson: "",
    },
  },
  {
    id: "s5",
    text: "一条广告展示给 1000 位用户，每位用户是否点击互相独立，点击概率都是 3%。统计点击的人数。",
    answer: "binomial",
    reason: "展示人数固定为 1000，每人独立且点击概率不变，统计的是成功（点击）人数。",
    conditions: ["n=1000 固定", "每位用户独立", "p=0.03 不变", "关心成功次数"],
    whyNot: {
      binomial: "",
      geometric: "几何分布问首次点击出现在第几位用户，而本题统计的是 1000 位用户中的点击总数。",
      hypergeometric: "每位用户的点击是独立的，不是从有限总体中不放回抽取。",
      poisson: "虽然 p 很小、n 很大时泊松可以近似二项，但本题给出了固定的 n 和 p，直接的模型是二项分布。",
    },
  },
  {
    id: "s6",
    text: "销售员每次拜访成交的概率是 20%，各次拜访相互独立。统计他第几次拜访才第一次成交。",
    answer: "geometric",
    reason: "拜访一直进行到第一次成功，统计的是首次成功所需的次数。",
    conditions: ["拜访次数不固定", "每次独立、概率 0.2 不变", "首次成交就停止"],
    whyNot: {
      binomial: "二项分布需要固定的试验次数 n，并统计成功次数；本题关心的是第几次首次成功。",
      geometric: "",
      hypergeometric: "没有有限总体，也不是不放回抽样。",
      poisson: "没有“固定区间内的事件次数”，而是“等待第一次成功”。",
    },
  },
  {
    id: "s7",
    text: "一箱 30 个零件中混有 4 个次品。随机不放回地取 6 个零件检查，统计其中次品的个数。",
    answer: "hypergeometric",
    reason: "有限总体（30 个零件，其中 4 个次品）且不放回抽样，抽样量固定 6 个。",
    conditions: ["N=30，K=4", "不放回", "n=6 固定", "关心次品个数"],
    whyNot: {
      binomial: "总体很小，不放回时次品比例每次都在变，各次不独立，不能用二项分布。",
      geometric: "抽样量固定，关心的不是首次成功的次数。",
      hypergeometric: "",
      poisson: "没有固定时间（空间）区间内的事件计数。",
    },
  },
  {
    id: "s8",
    text: "网站平均每分钟收到 120 个访问请求，请求随机且相互独立。统计某一分钟内收到的请求数量。",
    answer: "poisson",
    reason: "统计的是固定时间区间（1 分钟）内的事件次数，平均发生率为 λ=120。",
    conditions: ["固定时间区间", "事件独立随机发生", "平均发生率稳定", "关心事件次数"],
    whyNot: {
      binomial: "没有固定的试验次数 n 和每次试验的成功概率 p，只有平均发生率。",
      geometric: "不是等待首次成功，而是统计固定时间内的次数。",
      hypergeometric: "不是从有限总体中不放回抽样。",
      poisson: "",
    },
  },
  {
    id: "s9",
    text: "质检员从一大批产品中随机取 5 件检查，每次取完都放回去再取（有放回），产品不合格率 8%。统计取出的不合格品件数。",
    answer: "binomial",
    reason: "有放回抽样使每次抽取的不合格概率始终是 8%，各次独立，抽取次数固定为 5。",
    conditions: ["有放回", "n=5 固定", "p=0.08 不变且独立", "关心成功次数"],
    whyNot: {
      binomial: "",
      geometric: "抽取次数固定为 5，关心的是不合格品个数，而不是第一次抽到不合格品的次数。",
      hypergeometric: "超几何对应不放回抽样；本题放回，各次独立。",
      poisson: "没有固定时间区间，而是固定次数的抽取。",
    },
  },
  {
    id: "s10",
    text: "一条生产线每小时出现的外观缺陷数量没有固定上限，平均每小时 3 处，缺陷随机分布在时间上。统计下一小时的缺陷数。",
    answer: "poisson",
    reason: "固定时间区间内的事件（缺陷）次数，平均发生率 λ=3，没有明确的“试验次数上限”。",
    conditions: ["固定的 1 小时", "缺陷随机、独立发生", "平均发生率 λ=3"],
    whyNot: {
      binomial: "二项分布有上限 n，这里缺陷数没有明确的 n 次试验，只给了平均发生率。",
      geometric: "不是等待首次出现缺陷，而是统计固定一小时内的缺陷数。",
      hypergeometric: "没有有限总体的不放回抽样。",
      poisson: "",
    },
  },
];
