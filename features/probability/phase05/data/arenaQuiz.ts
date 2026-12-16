import type { QuizBlockQuestion } from "../../phase02/components/QuizBlock";

/** 第 30 课“综合对比实验”下方的知识检查：根据现实问题选择模型并计算（不是辨认公式） */
export const ARENA_QUIZ: QuizBlockQuestion[] = [
  {
    id: "a30-1",
    level: "application",
    question: "一台设备平均每小时故障 2 次，故障随机独立发生。接下来 30 分钟内恰好故障 1 次的概率，应该用哪个模型？",
    options: [
      { text: "泊松分布，$\\lambda=1$（30 分钟的平均次数）", note: "固定时间区间内的次数用泊松；30 分钟是半小时，所以 $\\lambda=2\\times0.5=1$，$P(X=1)=e^{-1}\\approx0.3679$。" },
      { text: "泊松分布，$\\lambda=2$", note: "$\\lambda=2$ 是每小时的平均次数；区间改成 30 分钟后，$\\lambda$ 也要按比例缩小。" },
      { text: "二项分布，$n=2$", note: "没有固定的试验次数，只有时间区间内的平均发生率。" },
    ],
    correctIndex: 0,
    explanation: "区间变了，$\\lambda$ 要跟着换算：$\\lambda_{\\text{区间}}=\\lambda_{\\text{每小时}}\\times\\text{小时数}$。",
  },
  {
    id: "a30-2",
    level: "application",
    question: "仓库有 50 个零件，其中 5 个次品。随机不放回地取 4 个，求恰好取到 1 个次品的概率，应该用哪个模型？",
    options: [
      { text: "二项分布 $B(4,0.1)$", note: "不放回时每次取到次品的概率会变，各次不独立；$B(4,0.1)$ 只是近似。" },
      { text: "超几何分布 $H(50,5,4)$", note: "有限总体、不放回、抽样量固定，正是超几何分布：$P=\\dfrac{C_5^1C_{45}^3}{C_{50}^4}$。" },
      { text: "几何分布", note: "几何分布关心首次成功的等待次数，本题抽样量固定为 4。" },
    ],
    correctIndex: 1,
    explanation: "看到“有限总体 + 不放回 + 固定抽样量”，就选超几何分布。",
  },
  {
    id: "a30-3",
    level: "comprehensive",
    question: "每次焊接成功率为 70%，各次相互独立。求“第 3 次焊接才第一次成功”的概率。",
    options: [
      { text: "几何分布：$0.3^2\\times0.7=0.063$", note: "前两次必须失败（各 0.3），第三次成功（0.7），$P(X=3)=(1-p)^{2}p=0.063$。" },
      { text: "二项分布：$0.7^3=0.343$", note: "这是“3 次全部成功”的概率，不是“第 3 次才首次成功”。" },
      { text: "几何分布：$0.7^2\\times0.3=0.147$", note: "把成功概率与失败概率写反了。" },
    ],
    correctIndex: 0,
    explanation: "“第几次首次成功”是几何分布：$P(X=k)=(1-p)^{k-1}p$。",
  },
];
