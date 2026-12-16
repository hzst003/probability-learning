import {
  frequencyTable,
  formatPercent,
  type BayesInput,
} from "../utils/probability";

interface BayesFrequencyChartProps {
  total: number;
  input: BayesInput;
}

const X = 20;
const W = 600;

interface Seg {
  label: string;
  value: number;
  color: string;
}

function Bar({ y, segs, base }: { y: number; segs: Seg[]; base: number }) {
  const widths = segs.map((seg) => (base > 0 ? (seg.value / base) * W : 0));
  const starts = widths.map((_, i) => X + widths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <g>
      <rect x={X} y={y} width={W} height="34" rx="6" fill="#F1F5F9" stroke="#CBD5E1" />
      {segs.map((seg, i) => {
        const width = widths[i];
        const x = starts[i];
        return (
          <g key={seg.label}>
            <rect x={x} y={y} width={width} height="34" fill={seg.color} />
            {width > 80 ? (
              <text x={x + width / 2} y={y + 22} textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
                {seg.label} {seg.value}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/**
 * 频数图：把 total 个产品逐层拆分。每条横条的长度与件数成比例。
 * 第 1 条：真实情况；第 2 条：真实情况 × 检测结果；第 3 条：只看检测阳性的产品。
 * 数量由概率四舍五入换算，仅用于展示。
 */
export function BayesFrequencyChart({ total, input }: BayesFrequencyChartProps) {
  const f = frequencyTable(total, input);
  const posterior = f.positives > 0 ? f.truePositive / f.positives : 0;

  const BLUE = "#2563EB";
  const ORANGE = "#EA580C";
  const GRAY = "#94A3B8";
  const LIGHT = "#CBD5E1";

  return (
    <svg
      viewBox="0 0 640 370"
      className="h-auto w-full min-w-[560px]"
      role="img"
      aria-label={`${total} 个产品的频数图：阳性 ${f.positives} 个，其中真不合格 ${f.truePositive} 个`}
    >
      <text x={X} y="20" fill="#0F172A" fontSize="13" fontWeight="700">
        ① 全部 {total} 个产品：真实情况
      </text>
      <Bar
        y={28}
        base={total}
        segs={[
          { label: "不合格", value: f.bad, color: BLUE },
          { label: "合格", value: f.good, color: LIGHT },
        ]}
      />
      <text x={X} y="82" fill="#475569" fontSize="12">
        <tspan fill={BLUE} fontWeight="700">■</tspan> 不合格 {f.bad} 个（{formatPercent(f.bad / total, 2)}）
        <tspan dx="16" fill={GRAY} fontWeight="700">■</tspan> 合格 {f.good} 个
      </text>

      <text x={X} y="116" fill="#0F172A" fontSize="13" fontWeight="700">
        ② 再按检测结果拆分
      </text>
      <Bar
        y={124}
        base={total}
        segs={[
          { label: "真阳性", value: f.truePositive, color: BLUE },
          { label: "漏检", value: f.falseNegative, color: "#1E3A8A" },
          { label: "误报", value: f.falsePositive, color: ORANGE },
          { label: "真阴性", value: f.trueNegative, color: LIGHT },
        ]}
      />
      <text x={X} y="178" fill="#475569" fontSize="12">
        <tspan fill={BLUE} fontWeight="700">■</tspan> 不合格且阳性（真阳性）{f.truePositive}
        <tspan dx="12" fill="#1E3A8A" fontWeight="700">■</tspan> 不合格但阴性（漏检）{f.falseNegative}
      </text>
      <text x={X} y="196" fill="#475569" fontSize="12">
        <tspan fill={ORANGE} fontWeight="700">■</tspan> 合格但阳性（误报）{f.falsePositive}
        <tspan dx="12" fill={GRAY} fontWeight="700">■</tspan> 合格且阴性（真阴性）{f.trueNegative}
      </text>

      <text x={X} y="232" fill="#0F172A" fontSize="13" fontWeight="700">
        ③ 只看检测阳性的 {f.positives} 个产品（放大后，整条横条 = {f.positives} 个）
      </text>
      <Bar
        y={240}
        base={f.positives}
        segs={[
          { label: "真不合格", value: f.truePositive, color: BLUE },
          { label: "误报（其实合格）", value: f.falsePositive, color: ORANGE },
        ]}
      />
      <text x={X} y="298" fill="#1D4ED8" fontSize="13" fontWeight="700">
        {f.positives > 0 ? `阳性产品中真正不合格：${f.truePositive} ÷ ${f.positives} = ${formatPercent(posterior, 2)}（后验概率）` : "没有产品被检测为阳性"}
      </text>
      <text x={X} y="318" fill="#9A3412" fontSize="13" fontWeight="700">
        {f.positives > 0 ? `阳性产品中其实是合格品（误报）：${f.falsePositive} ÷ ${f.positives} = ${formatPercent(1 - posterior, 2)}` : ""}
      </text>
      <text x={X} y="344" fill="#64748B" fontSize="11">
        注：横条长度与件数成比例；件数由概率四舍五入为整数得到。
      </text>
    </svg>
  );
}
