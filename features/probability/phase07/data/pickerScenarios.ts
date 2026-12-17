/** 第 40 课：连续概率分布选择器的场景数据（正态、均匀、指数） */

export type ContinuousModelId = "normal" | "uniform" | "exponential";

export const CONTINUOUS_MODEL_IDS: ContinuousModelId[] = ["normal", "uniform", "exponential"];

export interface ContinuousModelInfo {
  name: string;
  /** KaTeX：记号 */
  notation: string;
  /** KaTeX：密度函数 */
  formula: string;
  /** KaTeX：平均值与方差 */
  moments: string;
  /** 一句话说明它回答什么问题 */
  asks: string;
  /** 关键模型假设（用于所有场景共用的“模型假设”提示） */
  assumptions: string[];
}

export const CONTINUOUS_MODELS: Record<ContinuousModelId, ContinuousModelInfo> = {
  normal: {
    name: "正态分布",
    notation: "X\\sim N(\\mu,\\sigma^2)",
    formula: "f(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}},\\ x\\in(-\\infty,+\\infty)",
    moments: "E(X)=\\mu,\\quad D(X)=\\sigma^2",
    asks: "数据围绕平均值 μ 对称波动，中间多、两头少。",
    assumptions: ["取值围绕一个中心 μ 上下对称波动", "离中心越远越少见，由大量微小随机因素叠加而成"],
  },
  uniform: {
    name: "均匀分布",
    notation: "X\\sim U(a,b)",
    formula: "f(x)=\\frac{1}{b-a},\\ a\\leq x\\leq b\\ (\\text{其他位置为 }0)",
    moments: "E(X)=\\frac{a+b}{2},\\quad D(X)=\\frac{(b-a)^2}{12}",
    asks: "在有限区间 [a, b] 内，每个位置“等可能”。",
    assumptions: ["取值范围是有限区间 [a, b]", "区间内密度处处相等（没有哪个位置更容易出现）"],
  },
  exponential: {
    name: "指数分布",
    notation: "X\\sim\\text{Exp}(\\lambda)",
    formula: "f(x)=\\lambda e^{-\\lambda x},\\ x\\geq0",
    moments: "E(X)=\\frac{1}{\\lambda},\\quad D(X)=\\frac{1}{\\lambda^2}",
    asks: "事件以恒定速率 λ 随机发生时，下一次事件要等多久。",
    assumptions: ["事件以恒定的平均速率随机发生", "过去发生了什么不影响未来（无记忆性），等待时间非负"],
  },
};

export interface PickerScenario {
  id: string;
  text: string;
  answer: ContinuousModelId;
  /** 判断理由 */
  reason: string;
  /** 本题的关键模型假设 */
  assumptions: string[];
  /** 为什么其他两个模型不合适 */
  whyNot: Record<ContinuousModelId, string>;
  /** 用于画密度曲线的示例参数 */
  curve:
    | { kind: "normal"; mu: number; sigma: number; xLabel: string }
    | { kind: "uniform"; a: number; b: number; xLabel: string }
    | { kind: "exponential"; lambda: number; xLabel: string };
  /** 示例参数的文字说明 */
  example: string;
}

export const PICKER_SCENARIOS: PickerScenario[] = [
  {
    id: "s1",
    text: "测量 1000 件产品的重量：大部分产品接近 500 克，偏轻、偏重的产品都比较少，而且偏离越远越少。",
    answer: "normal",
    reason: "数据围绕平均值 500 克上下对称地波动，离平均值越远越少见，形成中间高、两边低的钟形——这是正态分布的典型特征。",
    assumptions: ["重量由机器、原材料、测量误差等大量微小因素叠加而成", "平均值居中，偏轻与偏重的可能性对称"],
    whyNot: {
      normal: "",
      uniform: "均匀分布要求区间内每个位置等可能，但产品重量在 500 克附近明显更集中，不是平坦的矩形。",
      exponential: "指数分布的曲线单调递减且只取非负值，没有“中间多、两头少”的峰，更不对称。",
    },
    curve: { kind: "normal", mu: 500, sigma: 2, xLabel: "产品重量 x（克）" },
    example: "示例：μ=500 克，σ=2 克",
  },
  {
    id: "s2",
    text: "公交车每 10 分钟发一班车，乘客在两班车之间的任意时刻随机到达车站，记等待下一班车的时间。",
    answer: "uniform",
    reason: "乘客到达时刻在 10 分钟内“等可能”，等待时间被限制在 0~10 分钟，密度处处相等，是均匀分布 U(0, 10)。",
    assumptions: ["到达时刻与发车时间无关，在固定间隔内随机", "等待时间只能取 0 到 10 之间的值"],
    whyNot: {
      normal: "等待时间不会集中在 5 分钟附近，也不会取到 0~10 分钟以外的值，不是钟形。",
      uniform: "",
      exponential: "指数分布认为等待很短最常见、很长也可能，没有上限；但这里最多等 10 分钟，且每个时长等可能。",
    },
    curve: { kind: "uniform", a: 0, b: 10, xLabel: "等待时间 x（分钟）" },
    example: "示例：U(0, 10)，平均等待 5 分钟",
  },
  {
    id: "s3",
    text: "设备在恒定的故障率下运行（平均每小时 0.5 次随机故障），记从现在起等待下一次故障发生的时间。",
    answer: "exponential",
    reason: "故障以恒定速率随机发生，等待下一次故障的时间服从指数分布，曲线从 λ 开始单调递减，并具有无记忆性。",
    assumptions: ["故障发生率 λ 恒定，设备没有老化或磨合期", "已经运行多久不影响未来的故障概率"],
    whyNot: {
      normal: "等待时间不会是“围绕某个中心对称波动”：越短越常见、越长越少见，而且不能取负值。",
      uniform: "等待时间没有固定的上限，也不是每个时长等可能：越短的等待时间概率密度越大。",
      exponential: "",
    },
    curve: { kind: "exponential", lambda: 0.5, xLabel: "等待时间 x（小时）" },
    example: "示例：λ=0.5 次/小时，平均等待 2 小时",
  },
  {
    id: "s4",
    text: "生产产品的加工误差（实际尺寸 − 标准尺寸）：误差可正可负，多数接近 0，大误差很少见。",
    answer: "normal",
    reason: "加工误差由许多微小、独立的随机因素叠加而成，围绕 0 对称，呈钟形，用 N(0, σ²) 描述最自然。",
    assumptions: ["误差来源很多且彼此独立、单个因素的影响都很小", "没有系统性偏差（均值接近 0）"],
    whyNot: {
      normal: "",
      uniform: "均匀分布认为各个误差大小等可能；但实际中小误差远比大误差常见。",
      exponential: "指数分布只能取非负值，而加工误差可正可负；它的曲线也不是对称的。",
    },
    curve: { kind: "normal", mu: 0, sigma: 0.05, xLabel: "加工误差 x（毫米）" },
    example: "示例：μ=0 毫米，σ=0.05 毫米",
  },
  {
    id: "s5",
    text: "设备在单位时间内平均发生 2 次随机故障，且故障彼此独立，记两次故障之间的等待时间。",
    answer: "exponential",
    reason: "单位时间内平均发生率恒定为 λ=2，故障独立随机发生（泊松过程），相邻两次事件的间隔服从指数分布 Exp(2)。",
    assumptions: ["故障彼此独立，发生率恒定", "等待时间 X≥0，平均等待 1/λ = 0.5 个时间单位"],
    whyNot: {
      normal: "间隔时间是明显右偏的：很短的间隔最常见，偶尔出现很长的间隔，不是对称的钟形。",
      uniform: "间隔没有固定上限，也不是各个时长等可能：越短越容易出现。",
      exponential: "",
    },
    curve: { kind: "exponential", lambda: 2, xLabel: "间隔时间 x（时间单位）" },
    example: "示例：λ=2，平均等待 0.5",
  },
  {
    id: "s6",
    text: "路口红灯固定 60 秒，行人在红灯周期内的任意时刻随机到达，记他到达后还要等多久才变绿灯。",
    answer: "uniform",
    reason: "行人到达时刻在 60 秒周期内等可能，剩余等待时间在 0~60 秒内取值，密度恒定，是均匀分布 U(0, 60)。",
    assumptions: ["到达时刻与红灯周期无关，在周期内等可能", "等待时间范围是有限区间 [0, 60]"],
    whyNot: {
      normal: "剩余等待时间不会集中在 30 秒附近，也不会超出 0~60 秒。",
      uniform: "",
      exponential: "指数分布没有上限，也不是等可能；这里每个剩余时长出现的可能性相同。",
    },
    curve: { kind: "uniform", a: 0, b: 60, xLabel: "剩余等待时间 x（秒）" },
    example: "示例：U(0, 60)，平均等待 30 秒",
  },
  {
    id: "s7",
    text: "某电子元件处于“偶发故障期”（没有明显老化），平均寿命 1000 小时，记它的使用寿命。",
    answer: "exponential",
    reason: "偶发故障期的故障率近似恒定，寿命近似服从指数分布 Exp(0.001)，平均寿命 1/λ = 1000 小时。",
    assumptions: ["故障率近似恒定，没有磨损老化", "寿命非负，右偏"],
    whyNot: {
      normal: "若元件有明显老化（集中在某个寿命附近失效），才可能用正态近似；偶发故障期的寿命是右偏的。",
      uniform: "寿命没有固定的上限，也不是各个时长等可能。",
      exponential: "",
    },
    curve: { kind: "exponential", lambda: 1, xLabel: "寿命 x（千小时）" },
    example: "示例：以千小时为单位，λ=1 次/千小时，平均寿命 1 千小时（1000 小时）",
  },
  {
    id: "s8",
    text: "用同一台仪器对一个标准零件反复测量 200 次，每次读数都围绕真实尺寸上下随机波动。",
    answer: "normal",
    reason: "测量误差来自许多微小随机因素，读数围绕真实值对称分布，近似服从正态分布。",
    assumptions: ["测量误差随机、无系统偏差", "多个微小误差源叠加"],
    whyNot: {
      normal: "",
      uniform: "读数不会在某个区间内处处等可能，靠近真实值的读数明显更多。",
      exponential: "读数可以高于也可以低于真实值，而指数分布只取非负值且不对称。",
    },
    curve: { kind: "normal", mu: 10, sigma: 0.02, xLabel: "测量读数 x（毫米）" },
    example: "示例：真实尺寸 μ=10 毫米，σ=0.02 毫米",
  },
];
