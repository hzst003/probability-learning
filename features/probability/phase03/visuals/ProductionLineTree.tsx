import { formatProb, totalProbability, type ProductionLine } from "../utils/probability";

interface ProductionLineTreeProps {
  lines: ProductionLine[];
}

const HALO = {
  stroke: "#FFFFFF",
  strokeWidth: 4,
  paintOrder: "stroke" as const,
};

/** 全概率公式的概率树：第一层按生产线，第二层按是否不合格 */
export function ProductionLineTree({ lines }: ProductionLineTreeProps) {
  const result = totalProbability(lines);
  const height = lines.length * 70 + 40;
  const rootX = 30;
  const l1X = 230;
  const l2X = 470;
  const rootY = height / 2 - 6;

  return (
    <svg
      viewBox={`0 0 780 ${height + 20}`}
      className="h-auto w-full min-w-[640px]"
      role="img"
      aria-label={`全概率公式概率树，整体不合格率 ${formatProb(result.total, 5)}`}
    >
      <circle cx={rootX} cy={rootY} r="9" fill="#2563EB" />
      <text x={rootX} y={rootY + 28} textAnchor="middle" fill="#475569" fontSize="12">
        抽一个产品
      </text>

      {lines.map((line, index) => {
        const y1 = 40 + index * ((height - 80) / Math.max(lines.length - 1, 1));
        const badY = y1 - 18;
        const goodY = y1 + 18;
        const contribution = result.contributions[index];
        return (
          <g key={`${line.name}-${index}`}>
            <line x1={rootX} y1={rootY} x2={l1X} y2={y1} stroke="#2563EB" strokeWidth="2" />
            <text
              x={(rootX + l1X) / 2}
              y={(rootY + y1) / 2 + (y1 < rootY ? -6 : y1 > rootY ? 14 : -8)}
              textAnchor="middle"
              fill="#0F172A"
              fontSize="12"
              fontWeight="600"
              {...HALO}
            >
              P(来自{line.name}) = {formatProb(line.share, 3)}
            </text>
            <circle cx={l1X} cy={y1} r="8" fill="#2563EB" />
            <text x={l1X - 14} y={y1 + 4} textAnchor="end" fill="#1D4ED8" fontSize="13" fontWeight="700">
              {line.name}
            </text>

            <line x1={l1X} y1={y1} x2={l2X} y2={badY} stroke="#EA580C" strokeWidth="2" />
            <text x={(l1X + l2X) / 2} y={(y1 + badY) / 2 - 5} textAnchor="middle" fill="#9A3412" fontSize="12" fontWeight="600" {...HALO}>
              不合格 {formatProb(line.rate, 3)}
            </text>
            <circle cx={l2X} cy={badY} r="6" fill="#EA580C" />
            <text x={l2X + 14} y={badY + 4} fill="#9A3412" fontSize="12" fontWeight="600">
              {formatProb(line.share, 3)}×{formatProb(line.rate, 3)} = {formatProb(contribution, 5)}
            </text>

            <line x1={l1X} y1={y1} x2={l2X} y2={goodY} stroke="#94A3B8" strokeWidth="1.5" />
            <text x={(l1X + l2X) / 2} y={(y1 + goodY) / 2 + 15} textAnchor="middle" fill="#475569" fontSize="12" {...HALO}>
              合格 {formatProb(1 - line.rate, 3)}
            </text>
            <circle cx={l2X} cy={goodY} r="5" fill="#94A3B8" />
            <text x={l2X + 14} y={goodY + 4} fill="#64748B" fontSize="12">
              {formatProb(line.share, 3)}×{formatProb(1 - line.rate, 3)} = {formatProb(line.share * (1 - line.rate), 5)}
            </text>
          </g>
        );
      })}

      <text x="10" y={height + 8} fill="#9A3412" fontSize="13" fontWeight="700">
        P(不合格) = {result.contributions.map((c) => formatProb(c, 5)).join(" + ")} = {formatProb(result.total, 5)}
        {result.valid ? "" : "（占比之和不为 1，不是完备事件组）"}
      </text>
    </svg>
  );
}
