"use client";

import { useId } from "react";
import {
  LESSON16_TABLE,
  distanceForOverlap,
  summarizeContingency,
  type ContingencyTable,
} from "../utils/probability";

export type VennGiven = "none" | "A" | "B";

interface ConditionalVennProps {
  /** 已知条件：none 没有条件；B 已知故障；A 已知有焊接问题 */
  given?: VennGiven;
  table?: ContingencyTable;
}

const RECT = { x: 20, y: 24, w: 600, h: 280 };
const CY = RECT.y + RECT.h / 2;

/**
 * 集合图（韦恩图）：矩形表示全部产品，圆 B = 故障，圆 A = 存在焊接问题。
 * 矩形面积与圆面积都与产品数量成比例；两圆的重叠面积也严格对应 A∩B 的产品数量。
 */
export function ConditionalVenn({ given = "none", table = LESSON16_TABLE }: ConditionalVennProps) {
  const uid = useId().replace(/:/g, "");
  const summary = summarizeContingency(table);
  const unitArea = (RECT.w * RECT.h) / summary.total; // 每个产品占的面积
  const rA = Math.sqrt((summary.nA * unitArea) / Math.PI);
  const rB = Math.sqrt((summary.nB * unitArea) / Math.PI);
  const d = distanceForOverlap(rA, rB, table.ab * unitArea);
  const cx = RECT.x + RECT.w / 2;
  const xB = cx - d / 2;
  const xA = cx + d / 2;

  const bOnlyMid = (xB - rB + (xA - rA)) / 2;
  const lensMid = (xA - rA + (xB + rB)) / 2;
  const aOnlyMid = (xB + rB + (xA + rA)) / 2;

  const dimB = given === "A";
  const dimA = given === "B";
  const universeFaded = given !== "none";

  const sampleSpace =
    given === "B" ? summary.nB : given === "A" ? summary.nA : summary.total;
  const sampleLabel =
    given === "B"
      ? `已知故障：样本空间 = 圆 B，共 ${sampleSpace} 个`
      : given === "A"
        ? `已知有焊接问题：样本空间 = 圆 A，共 ${sampleSpace} 个`
        : `没有条件：样本空间 = 全部产品，共 ${sampleSpace} 个`;

  return (
    <svg
      viewBox="0 0 640 360"
      className="h-auto w-full min-w-[520px]"
      role="img"
      aria-label={`条件概率集合图：${sampleLabel}`}
    >
      <defs>
        <clipPath id={`${uid}-clipA`}>
          <circle cx={xA} cy={CY} r={rA} />
        </clipPath>
        <clipPath id={`${uid}-clipB`}>
          <circle cx={xB} cy={CY} r={rB} />
        </clipPath>
      </defs>

      {/* 样本空间矩形 */}
      <rect
        x={RECT.x}
        y={RECT.y}
        width={RECT.w}
        height={RECT.h}
        rx="10"
        fill={universeFaded ? "#F1F5F9" : "#F8FAFC"}
        stroke="#94A3B8"
        strokeWidth="1.5"
      />
      <text x={RECT.x + 12} y={RECT.y + 22} fill="#475569" fontSize="14" fontWeight="600">
        全部 {summary.total} 个产品（样本空间 S）
      </text>
      <text x={RECT.x + RECT.w - 12} y={RECT.y + 22} textAnchor="end" fill="#475569" fontSize="13">
        既无故障也无焊接问题：{table.notANotB}
      </text>

      {/* 圆 B：故障 */}
      <circle
        cx={xB}
        cy={CY}
        r={rB}
        fill={dimB ? "#E2E8F0" : "#BFDBFE"}
        fillOpacity={dimB ? 0.5 : 0.85}
        stroke={dimB ? "#94A3B8" : "#2563EB"}
        strokeWidth={given === "B" ? 3.5 : 2}
      />
      {/* 圆 A：焊接问题 */}
      <circle
        cx={xA}
        cy={CY}
        r={rA}
        fill={dimA ? "#E2E8F0" : "#FED7AA"}
        fillOpacity={dimA ? 0.5 : 0.7}
        stroke={dimA ? "#94A3B8" : "#EA580C"}
        strokeWidth={given === "A" ? 3.5 : 2}
      />
      {/* 重叠部分 A∩B */}
      <g clipPath={`url(#${uid}-clipA)`}>
        <circle cx={xB} cy={CY} r={rB} fill="#16A34A" fillOpacity="0.55" />
      </g>
      <g clipPath={`url(#${uid}-clipB)`}>
        <circle cx={xA} cy={CY} r={rA} fill="none" stroke="#15803D" strokeWidth="2" />
      </g>

      {/* 区域标注 */}
      <text x={lensMid} y={CY + 5} textAnchor="middle" fill="#14532D" fontSize="18" fontWeight="700">
        {table.ab}
      </text>
      <text x={lensMid} y={CY + 24} textAnchor="middle" fill="#14532D" fontSize="12">
        A∩B
      </text>

      <text x={RECT.x + 12} y={RECT.y + 44} fill="#475569" fontSize="13">
        蓝色圆 B = 故障 {summary.nB} 个；橙色圆 A = 有焊接问题 {summary.nA} 个；绿色 = 两者都有 {table.ab} 个
      </text>

      <line x1={bOnlyMid} y1={CY} x2={RECT.x + 110} y2={CY + 96} stroke="#2563EB" strokeWidth="1" />
      <text x={RECT.x + 12} y={CY + 114} textAnchor="start" fill="#1D4ED8" fontSize="14" fontWeight="600">
        仅故障（无焊接问题）：{table.notAB}
      </text>

      <line x1={aOnlyMid} y1={CY} x2={RECT.x + RECT.w - 110} y2={CY + 96} stroke="#EA580C" strokeWidth="1" />
      <text x={RECT.x + RECT.w - 12} y={CY + 114} textAnchor="end" fill="#C2410C" fontSize="14" fontWeight="600">
        仅焊接问题（未故障）：{table.aNotB}
      </text>
      {/* 底部说明 */}
      <rect x={RECT.x} y={RECT.y + RECT.h + 12} width={RECT.w} height="32" rx="8" fill="#EFF6FF" />
      <text x={RECT.x + RECT.w / 2} y={RECT.y + RECT.h + 33} textAnchor="middle" fill="#1E3A8A" fontSize="14" fontWeight="600">
        {sampleLabel}
      </text>
    </svg>
  );
}
