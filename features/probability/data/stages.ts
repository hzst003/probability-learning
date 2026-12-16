import type { Stage } from "../types";

export const stages: Stage[] = [
  {
    id: 1,
    title: "随机事件与概率基础",
    description:
      "从生活中的不确定现象出发，建立随机事件、样本空间与概率的基本语言。",
    startLesson: 1,
    endLesson: 10,
  },
  {
    id: 2,
    title: "排列组合与条件概率",
    description:
      "掌握计数原理与条件概率，理解贝叶斯公式如何更新信念。",
    startLesson: 11,
    endLesson: 20,
  },
  {
    id: 3,
    title: "随机变量与离散分布",
    description:
      "用随机变量描述离散结果，熟悉伯努利、二项、泊松等经典分布。",
    startLesson: 21,
    endLesson: 30,
  },
  {
    id: 4,
    title: "连续型随机变量与概率密度",
    description:
      "从离散走向连续，理解密度曲线、正态分布与区间概率。",
    startLesson: 31,
    endLesson: 40,
  },
  {
    id: 5,
    title: "数学期望、方差与数字特征",
    description:
      "用期望、方差与相关系数刻画随机现象的中心位置与波动程度。",
    startLesson: 41,
    endLesson: 50,
  },
  {
    id: 6,
    title: "二维随机变量",
    description:
      "研究两个变量的联合规律，理解边缘分布、条件分布与独立性。",
    startLesson: 51,
    endLesson: 60,
  },
  {
    id: 7,
    title: "大数定律与中心极限定理",
    description:
      "理解频率稳定与样本均值趋近正态的深层原因，连接理论与模拟。",
    startLesson: 61,
    endLesson: 70,
  },
  {
    id: 8,
    title: "数理统计基础",
    description:
      "从总体与样本出发，建立参数估计、置信区间与假设检验框架。",
    startLesson: 71,
    endLesson: 80,
  },
  {
    id: 9,
    title: "统计推断与回归分析",
    description:
      "把检验与回归应用到真实数据，学习建模、拟合与残差诊断。",
    startLesson: 81,
    endLesson: 90,
  },
  {
    id: 10,
    title: "高级概率与综合应用",
    description:
      "进入随机过程、信息熵与综合项目，完成概率论能力闭环。",
    startLesson: 91,
    endLesson: 100,
  },
];
