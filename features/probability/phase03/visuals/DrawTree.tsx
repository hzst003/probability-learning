import { formatProb, twoDrawTree } from "../utils/probability";

interface DrawTreeProps {
  total: number;
  defective: number;
  replace: boolean;
}

const HALO = {
  stroke: "#FFFFFF",
  strokeWidth: 4,
  paintOrder: "stroke" as const,
};

function fraction(numerator: number, denominator: number): string {
  return `${numerator}/${denominator}`;
}

/**
 * 两次连续抽取的概率树。要求 1 ≤ defective ≤ total − 1，且 total ≥ 3。
 * 分支上写“分子/分母 ≈ 小数”，沿路径相乘得到右侧的联合概率。
 */
export function DrawTree({ total, defective, replace }: DrawTreeProps) {
  const good = total - defective;
  const tree = twoDrawTree(total, defective, replace);
  const nextTotal = replace ? total : total - 1;

  const badAfterBad = replace ? defective : defective - 1;
  const goodAfterBad = good;
  const badAfterGood = defective;
  const goodAfterGood = replace ? good : good - 1;

  const leaves = [
    {
      y: 52,
      label: "不合格 → 不合格",
      joint: tree.badBad,
      edge: fraction(badAfterBad, nextTotal),
      edgeP: tree.secondBadAfterBad,
      parent: 0,
      highlight: true,
    },
    {
      y: 118,
      label: "不合格 → 合格",
      joint: tree.badGood,
      edge: fraction(goodAfterBad, nextTotal),
      edgeP: tree.secondGoodAfterBad,
      parent: 0,
      highlight: false,
    },
    {
      y: 192,
      label: "合格 → 不合格",
      joint: tree.goodBad,
      edge: fraction(badAfterGood, nextTotal),
      edgeP: tree.secondBadAfterGood,
      parent: 1,
      highlight: false,
    },
    {
      y: 258,
      label: "合格 → 合格",
      joint: tree.goodGood,
      edge: fraction(goodAfterGood, nextTotal),
      edgeP: tree.secondGoodAfterGood,
      parent: 1,
      highlight: false,
    },
  ];
  const level1 = [
    { y: 85, name: "第 1 次：不合格", edge: fraction(defective, total), p: tree.firstBad, hot: true },
    { y: 225, name: "第 1 次：合格", edge: fraction(good, total), p: tree.firstGood, hot: false },
  ];

  const rootX = 36;
  const l1X = 250;
  const l2X = 470;
  const rootY = 155;
  const sum = tree.badBad + tree.badGood + tree.goodBad + tree.goodGood;

  return (
    <svg
      viewBox="0 0 780 320"
      className="h-auto w-full min-w-[640px]"
      role="img"
      aria-label={`${replace ? "有放回" : "不放回"}连续抽取两件产品的概率树，两件都不合格的概率 ${formatProb(tree.badBad, 5)}`}
    >
      <text x="10" y="18" fill="#0F172A" fontSize="14" fontWeight="700">
        {replace ? "有放回抽取" : "不放回抽取"}（共 {total} 件，不合格 {defective} 件，合格 {good} 件）
      </text>

      {/* 根节点 */}
      <circle cx={rootX} cy={rootY} r="9" fill="#2563EB" />
      <text x={rootX} y={rootY + 28} textAnchor="middle" fill="#475569" fontSize="12">
        开始
      </text>

      {/* 第一层 */}
      {level1.map((node) => (
        <g key={node.name}>
          <line
            x1={rootX}
            y1={rootY}
            x2={l1X}
            y2={node.y}
            stroke={node.hot ? "#EA580C" : "#94A3B8"}
            strokeWidth="2"
          />
          <text
            x={(rootX + l1X) / 2}
            y={(rootY + node.y) / 2 + (node.hot ? -8 : 16)}
            textAnchor="middle"
            fill="#0F172A"
            fontSize="12"
            fontWeight="600"
            {...HALO}
          >
            {node.edge} ≈ {formatProb(node.p)}
          </text>
          <circle cx={l1X} cy={node.y} r="8" fill={node.hot ? "#EA580C" : "#64748B"} />
          <text x={l1X} y={node.y + (node.hot ? -14 : 24)} textAnchor="middle" fill="#334155" fontSize="12" fontWeight="600">
            {node.name}
          </text>
        </g>
      ))}

      {/* 第二层 */}
      {leaves.map((leaf) => {
        const parentY = level1[leaf.parent].y;
        return (
          <g key={leaf.label}>
            <line
              x1={l1X}
              y1={parentY}
              x2={l2X}
              y2={leaf.y}
              stroke={leaf.highlight ? "#16A34A" : "#94A3B8"}
              strokeWidth={leaf.highlight ? 2.5 : 1.8}
            />
            <text
              x={(l1X + l2X) / 2}
              y={(parentY + leaf.y) / 2 + (leaf.y < parentY ? -6 : 14)}
              textAnchor="middle"
              fill="#0F172A"
              fontSize="12"
              fontWeight="600"
              {...HALO}
            >
              {leaf.edge} ≈ {formatProb(leaf.edgeP)}
            </text>
            <circle cx={l2X} cy={leaf.y} r="7" fill={leaf.highlight ? "#16A34A" : "#64748B"} />
            <text x={l2X + 16} y={leaf.y - 2} fill="#0F172A" fontSize="13" fontWeight="600">
              {leaf.label}
            </text>
            <text x={l2X + 16} y={leaf.y + 15} fill={leaf.highlight ? "#166534" : "#475569"} fontSize="12">
              联合概率 ≈ {formatProb(leaf.joint, 5)}
            </text>
          </g>
        );
      })}

      <text x="10" y="306" fill="#475569" fontSize="12">
        四条路径联合概率之和 = {formatProb(sum, 6)}（应为 1）
      </text>
    </svg>
  );
}
