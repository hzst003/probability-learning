"use client";

import { type JointTable, calculateMarginalDistributionX, calculateMarginalDistributionY, fmtP, maxCell, tableTotal } from "../utils/joint";

export interface CellRef {
  i: number;
  j: number;
}

interface JointHeatmapProps {
  table: JointTable;
  /** 行变量（纵向）名称，默认 X */
  xName?: string;
  /** 列变量（横向）名称，默认 Y */
  yName?: string;
  /** 取值的显示文字，例如 (v) => `${v} 件` */
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  selected?: CellRef | null;
  onSelect?: (cell: CellRef) => void;
  /** 高亮某一行（X 取某个值）或某一列（Y 取某个值）：绿色 */
  highlightRow?: number | null;
  highlightCol?: number | null;
  /** 显示每行、每列的和（边缘概率） */
  showSums?: boolean;
  onRowClick?: (i: number) => void;
  onColClick?: (j: number) => void;
  /** 额外高亮：橙色阈值区域内的单元格（第 53 课用不到时可省略） */
  orangeCells?: (i: number, j: number) => boolean;
  ariaLabel: string;
}

function cellColors(p: number, max: number, tone: "blue" | "green" | "orange"): { bg: string; fg: string } {
  const ratio = max > 0 && Number.isFinite(p) ? Math.min(1, Math.max(0, p / max)) : 0;
  const alpha = 0.08 + 0.82 * ratio;
  const rgb = tone === "green" ? "22,163,74" : tone === "orange" ? "249,115,22" : "37,99,235";
  return { bg: `rgba(${rgb},${alpha.toFixed(3)})`, fg: alpha > 0.5 ? "#FFFFFF" : "#0F172A" };
}

/**
 * 联合概率热力图（二维概率表）：每个格子是 P(X=x, Y=y)，蓝色越深概率越大。
 * 选中的行或列用绿色深浅表示，可在表的右侧和下方显示行和、列和（边缘概率）。
 */
export function JointHeatmap({
  table,
  xName = "X",
  yName = "Y",
  formatX = (v) => `${xName}=${v}`,
  formatY = (v) => `${yName}=${v}`,
  selected = null,
  onSelect,
  highlightRow = null,
  highlightCol = null,
  showSums = false,
  onRowClick,
  onColClick,
  orangeCells,
  ariaLabel,
}: JointHeatmapProps) {
  const max = maxCell(table);
  const rowSums = calculateMarginalDistributionX(table);
  const colSums = calculateMarginalDistributionY(table);
  const total = tableTotal(table);

  return (
    <div className="overflow-x-auto" role="group" aria-label={ariaLabel}>
      <table className="w-full min-w-[320px] border-separate border-spacing-1 text-center text-sm">
        <thead>
          <tr>
            <th className="rounded-md bg-[#F1F5F9] px-2 py-2 text-xs font-semibold text-[#475569]">
              {xName} \ {yName}
            </th>
            {table.ys.map((y, j) => (
              <th
                key={j}
                scope="col"
                className={`rounded-md px-2 py-2 text-xs font-semibold ${
                  highlightCol === j ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#EFF6FF] text-[#1D4ED8]"
                }`}
              >
                {onColClick ? (
                  <button type="button" className="w-full font-semibold underline-offset-2 hover:underline" onClick={() => onColClick(j)}>
                    {formatY(y)}
                  </button>
                ) : (
                  formatY(y)
                )}
              </th>
            ))}
            {showSums ? <th className="rounded-md bg-[#FFF7ED] px-2 py-2 text-xs font-semibold text-[#9A3412]">行和 P({xName})</th> : null}
          </tr>
        </thead>
        <tbody>
          {table.xs.map((x, i) => (
            <tr key={i}>
              <th
                scope="row"
                className={`rounded-md px-2 py-2 text-xs font-semibold ${
                  highlightRow === i ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#EFF6FF] text-[#1D4ED8]"
                }`}
              >
                {onRowClick ? (
                  <button type="button" className="w-full font-semibold underline-offset-2 hover:underline" onClick={() => onRowClick(i)}>
                    {formatX(x)}
                  </button>
                ) : (
                  formatX(x)
                )}
              </th>
              {table.ys.map((y, j) => {
                const p = table.p[i]?.[j] ?? 0;
                const inHighlight = highlightRow === i || highlightCol === j;
                const inOrange = orangeCells ? orangeCells(i, j) : false;
                const tone = inHighlight ? "green" : inOrange ? "orange" : "blue";
                const { bg, fg } = cellColors(p, max, tone);
                const isSelected = selected?.i === i && selected?.j === j;
                const content = (
                  <span className="block tabular-nums">
                    <span className="block text-base font-semibold">{fmtP(p)}</span>
                    <span className="block text-[11px] opacity-80">
                      ({x}, {y})
                    </span>
                  </span>
                );
                return (
                  <td key={j} className="p-0">
                    {onSelect ? (
                      <button
                        type="button"
                        onClick={() => onSelect({ i, j })}
                        aria-pressed={isSelected}
                        aria-label={`${xName}=${x}，${yName}=${y}，概率 ${fmtP(p)}`}
                        className={`block w-full min-w-[72px] rounded-md px-2 py-2.5 transition hover:brightness-95 ${
                          isSelected ? "ring-2 ring-[#0F172A] ring-offset-1" : ""
                        }`}
                        style={{ background: bg, color: fg }}
                      >
                        {content}
                      </button>
                    ) : (
                      <div
                        className={`min-w-[72px] rounded-md px-2 py-2.5 ${isSelected ? "ring-2 ring-[#0F172A] ring-offset-1" : ""}`}
                        style={{ background: bg, color: fg }}
                      >
                        {content}
                      </div>
                    )}
                  </td>
                );
              })}
              {showSums ? (
                <td
                  className={`rounded-md px-2 py-2.5 font-semibold tabular-nums ${
                    highlightRow === i ? "bg-[#DCFCE7] text-[#166534] ring-2 ring-[#16A34A]" : "bg-[#FFF7ED] text-[#9A3412]"
                  }`}
                >
                  {fmtP(rowSums[i]?.probability ?? 0)}
                </td>
              ) : null}
            </tr>
          ))}
          {showSums ? (
            <tr>
              <th scope="row" className="rounded-md bg-[#FFF7ED] px-2 py-2 text-xs font-semibold text-[#9A3412]">
                列和 P({yName})
              </th>
              {colSums.map((entry, j) => (
                <td
                  key={j}
                  className={`rounded-md px-2 py-2.5 font-semibold tabular-nums ${
                    highlightCol === j ? "bg-[#DCFCE7] text-[#166534] ring-2 ring-[#16A34A]" : "bg-[#FFF7ED] text-[#9A3412]"
                  }`}
                >
                  {fmtP(entry.probability)}
                </td>
              ))}
              <td className="rounded-md bg-[#F1F5F9] px-2 py-2.5 font-semibold tabular-nums text-[#0F172A]">总和 {fmtP(total)}</td>
            </tr>
          ) : null}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-[#64748B]">颜色越深，联合概率越大；括号里是这个格子对应的 ({xName}, {yName}) 取值。</p>
    </div>
  );
}
