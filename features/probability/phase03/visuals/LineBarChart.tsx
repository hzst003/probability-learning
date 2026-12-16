import { formatPercent, formatProb, totalProbability, type ProductionLine } from "../utils/probability";

interface LineBarChartProps {
  lines: ProductionLine[];
}

const COLORS = ["#2563EB", "#6366F1", "#0D9488", "#7C3AED", "#0891B2"];
const BAR_X = 40;
const BAR_W = 560;

interface Segment {
  label: string;
  value: number;
  color: string;
}

/** 一条按比例分段的横条，scaleMax 是整条横条代表的最大值 */
function StackedBar({
  y,
  title,
  segments,
  scaleMax,
  scaleLabel,
  totalLabel,
}: {
  y: number;
  title: string;
  segments: Segment[];
  scaleMax: number;
  scaleLabel: string;
  totalLabel: string;
}) {
  const widths = segments.map((seg) => (scaleMax > 0 ? (seg.value / scaleMax) * BAR_W : 0));
  const starts = widths.map((_, i) => BAR_X + widths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <g>
      <text x={BAR_X} y={y - 8} fill="#0F172A" fontSize="13" fontWeight="700">
        {title}
      </text>
      <rect x={BAR_X} y={y} width={BAR_W} height="30" rx="6" fill="#F1F5F9" stroke="#CBD5E1" />
      {segments.map((seg, i) => {
        const width = widths[i];
        const x = starts[i];
        return (
          <g key={seg.label}>
            <rect x={x} y={y} width={Math.max(width, 0)} height="30" fill={seg.color} />
            {width > 46 ? (
              <text x={x + width / 2} y={y + 20} textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                {seg.label}
              </text>
            ) : null}
          </g>
        );
      })}
      <text x={BAR_X} y={y + 48} fill="#64748B" fontSize="11">
        {scaleLabel}
      </text>
      <text x={BAR_X + BAR_W} y={y + 48} textAnchor="end" fill="#0F172A" fontSize="12" fontWeight="600">
        {totalLabel}
      </text>
    </g>
  );
}

/** 生产线概率分布图：产量占比、各线不合格率、各线贡献的不合格品概率 */
export function LineBarChart({ lines }: LineBarChartProps) {
  const result = totalProbability(lines);
  const maxRate = Math.max(0.1, ...lines.map((l) => l.rate));
  const contributionScale = Math.max(0.06, Math.ceil(result.total * 20) / 20 + 0.01);

  return (
    <svg
      viewBox="0 0 640 320"
      className="h-auto w-full min-w-[520px]"
      role="img"
      aria-label={`生产线概率分布图，整体不合格率 ${formatProb(result.total, 5)}`}
    >
      <StackedBar
        y={30}
        title="① 各生产线的产量占比 P(Aᵢ)（整条横条 = 100%）"
        segments={lines.map((line, i) => ({
          label: `${line.name} ${formatPercent(line.share, 1)}`,
          value: line.share,
          color: COLORS[i % COLORS.length],
        }))}
        scaleMax={1}
        scaleLabel="0%"
        totalLabel={`合计 ${formatPercent(result.shareSum, 1)}`}
      />

      {/* 各线不合格率 */}
      <text x={BAR_X} y={118} fill="#0F172A" fontSize="13" fontWeight="700">
        ② 各生产线的不合格率 P(B|Aᵢ)（整条横条 = {formatPercent(maxRate, 0)}）
      </text>
      {lines.map((line, i) => {
        const y = 128 + i * 30;
        const width = (line.rate / maxRate) * BAR_W;
        return (
          <g key={`${line.name}-${i}`}>
            <rect x={BAR_X} y={y} width={BAR_W} height="20" rx="4" fill="#F1F5F9" />
            <rect x={BAR_X} y={y} width={Math.max(width, 0)} height="20" rx="4" fill={COLORS[i % COLORS.length]} />
            <text x={BAR_X + 8} y={y + 14} fill={width > 120 ? "#FFFFFF" : "#0F172A"} fontSize="12" fontWeight="600">
              {line.name}：{formatPercent(line.rate, 1)}
            </text>
          </g>
        );
      })}

      <StackedBar
        y={128 + lines.length * 30 + 32}
        title="③ 各线贡献的不合格品概率 P(Aᵢ)P(B|Aᵢ)，相加 = 整体不合格率 P(B)"
        segments={lines.map((line, i) => ({
          label: `${line.name} ${formatProb(result.contributions[i], 4)}`,
          value: result.contributions[i],
          color: COLORS[i % COLORS.length],
        }))}
        scaleMax={contributionScale}
        scaleLabel={`0（整条横条 = ${formatProb(contributionScale, 3)}）`}
        totalLabel={`P(B) = ${formatProb(result.total, 5)}（${formatPercent(result.total, 2)}）`}
      />
    </svg>
  );
}
