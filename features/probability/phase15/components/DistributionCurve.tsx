"use client";

import { useId, useMemo } from "react";
import { refPdf } from "../utils/distributions";
import type { CriticalValues, TestDirection } from "../utils/hypothesis-testing";

interface DistributionCurveProps {
  /** null = 标准正态；数字 = t 分布自由度 */
  df: number | null;
  /** 检验统计量的位置 */
  stat?: number | null;
  critical?: CriticalValues | null;
  /** 给出方向时按方向画 P 值阴影 */
  pDirection?: TestDirection | null;
  /** 额外叠加一条对比曲线（例如标准正态 vs t） */
  compareDf?: number | null | undefined;
  /** 双侧中间区域（置信水平）阴影的临界值 */
  centralCritical?: number | null;
  height?: number;
  ariaLabel: string;
  statLabel?: string;
}

const W = 640;
const PAD_L = 16;
const PAD_R = 16;
const PAD_T = 18;
const PAD_B = 34;
const SAMPLES = 240;

function fmtTick(v: number) {
  return Math.abs(v) < 1e-9 ? "0" : String(Math.round(v * 100) / 100);
}

/** 标准正态 / t 分布密度曲线，可显示拒绝域、P 值尾部、统计量位置与临界值（纯 SVG，实时计算） */
export function DistributionCurve({
  df,
  stat = null,
  critical = null,
  pDirection = null,
  compareDf,
  centralCritical = null,
  height = 260,
  ariaLabel,
  statLabel,
}: DistributionCurveProps) {
  const clipId = useId();
  const H = height;
  const statFinite = stat !== null && Number.isFinite(stat) ? stat : null;
  const span = Math.max(4, Math.min(8, statFinite !== null ? Math.abs(statFinite) + 0.6 : 4));
  const xMin = -span;
  const xMax = span;
  const peak = refPdf(0, df);
  const comparePeak = compareDf !== undefined ? refPdf(0, compareDf) : 0;
  const yMax = Math.max(peak, comparePeak) * 1.12;

  const sx = (x: number) => PAD_L + ((x - xMin) / (xMax - xMin)) * (W - PAD_L - PAD_R);
  const sy = (y: number) => H - PAD_B - (y / yMax) * (H - PAD_T - PAD_B);
  const baseY = sy(0);

  const points = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i <= SAMPLES; i += 1) {
      const x = xMin + ((xMax - xMin) * i) / SAMPLES;
      out.push([x, refPdf(x, df)]);
    }
    return out;
  }, [df, xMin, xMax]);

  const comparePoints = useMemo(() => {
    if (compareDf === undefined) return null;
    const out: [number, number][] = [];
    for (let i = 0; i <= SAMPLES; i += 1) {
      const x = xMin + ((xMax - xMin) * i) / SAMPLES;
      out.push([x, refPdf(x, compareDf)]);
    }
    return out;
  }, [compareDf, xMin, xMax]);

  const linePath = (pts: [number, number][]) =>
    pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${sx(x).toFixed(2)},${sy(y).toFixed(2)}`).join(" ");

  /** [a, b] 区间下方的填充路径（a、b 会被截断到可视范围） */
  const areaPath = (a: number, b: number) => {
    const lo = Math.max(xMin, a);
    const hi = Math.min(xMax, b);
    if (!(hi > lo)) return "";
    const steps = 80;
    let d = `M${sx(lo).toFixed(2)},${baseY.toFixed(2)}`;
    for (let i = 0; i <= steps; i += 1) {
      const x = lo + ((hi - lo) * i) / steps;
      d += ` L${sx(x).toFixed(2)},${sy(refPdf(x, df)).toFixed(2)}`;
    }
    d += ` L${sx(hi).toFixed(2)},${baseY.toFixed(2)} Z`;
    return d;
  };

  const rejectAreas: string[] = [];
  if (critical?.lower !== null && critical?.lower !== undefined && Number.isFinite(critical.lower)) rejectAreas.push(areaPath(-Infinity, critical.lower));
  if (critical?.upper !== null && critical?.upper !== undefined && Number.isFinite(critical.upper)) rejectAreas.push(areaPath(critical.upper, Infinity));

  const pAreas: string[] = [];
  if (statFinite !== null && pDirection) {
    if (pDirection === "right") pAreas.push(areaPath(statFinite, Infinity));
    else if (pDirection === "left") pAreas.push(areaPath(-Infinity, statFinite));
    else {
      const a = Math.abs(statFinite);
      pAreas.push(areaPath(a, Infinity), areaPath(-Infinity, -a));
    }
  }

  const ticks: number[] = [];
  const step = span > 5 ? 2 : 1;
  for (let t = Math.ceil(xMin / step) * step; t <= xMax + 1e-9; t += step) ticks.push(t);

  const critLines = [critical?.lower, critical?.upper].filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const statVisible = statFinite !== null && Math.abs(statFinite) <= span ? statFinite : null;
  const statOff = stat !== null && !Number.isNaN(stat) && statVisible === null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      <defs>
        <clipPath id={clipId}>
          <rect x={PAD_L} y={0} width={W - PAD_L - PAD_R} height={H} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="#FFFFFF" />
      <g clipPath={`url(#${clipId})`}>
        {centralCritical !== null && Number.isFinite(centralCritical) ? (
          <path d={areaPath(-centralCritical, centralCritical)} fill="#DBEAFE" opacity={0.8} />
        ) : null}
        {rejectAreas.map((d, i) => (
          <path key={`r${i}`} d={d} fill="#FCA5A5" opacity={0.55} />
        ))}
        {pAreas.map((d, i) => (
          <path key={`p${i}`} d={d} fill="#2563EB" opacity={0.35} />
        ))}
        {comparePoints ? <path d={linePath(comparePoints)} fill="none" stroke="#F97316" strokeWidth={2} strokeDasharray="6 4" /> : null}
        <path d={linePath(points)} fill="none" stroke="#1D4ED8" strokeWidth={2.2} />
      </g>
      <line x1={PAD_L} y1={baseY} x2={W - PAD_R} y2={baseY} stroke="#94A3B8" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={sx(t)} y1={baseY} x2={sx(t)} y2={baseY + 4} stroke="#94A3B8" />
          <text x={sx(t)} y={baseY + 16} textAnchor="middle" fontSize={11} fill="#64748B">
            {fmtTick(t)}
          </text>
        </g>
      ))}
      {critLines.map((c, i) => (
        <g key={`c${i}`}>
          <line x1={sx(c)} y1={PAD_T} x2={sx(c)} y2={baseY} stroke="#DC2626" strokeDasharray="5 4" strokeWidth={1.5} />
          <text x={sx(c)} y={PAD_T - 4} textAnchor="middle" fontSize={11} fill="#DC2626">
            {fmtTick(Math.round(c * 1000) / 1000)}
          </text>
        </g>
      ))}
      {centralCritical !== null && Number.isFinite(centralCritical)
        ? [-centralCritical, centralCritical].map((c, i) => (
            <g key={`cc${i}`}>
              <line x1={sx(c)} y1={PAD_T} x2={sx(c)} y2={baseY} stroke="#2563EB" strokeDasharray="5 4" strokeWidth={1.5} />
              <text x={sx(c)} y={PAD_T - 4} textAnchor="middle" fontSize={11} fill="#1D4ED8">
                {fmtTick(Math.round(c * 1000) / 1000)}
              </text>
            </g>
          ))
        : null}
      {statVisible !== null ? (
        <g>
          <line x1={sx(statVisible)} y1={PAD_T + 6} x2={sx(statVisible)} y2={baseY} stroke="#0F172A" strokeWidth={2.2} />
          <circle cx={sx(statVisible)} cy={baseY} r={4.5} fill="#0F172A" />
          <text
            x={Math.min(W - PAD_R - 4, Math.max(PAD_L + 4, sx(statVisible)))}
            y={PAD_T + 18}
            textAnchor={sx(statVisible) > W - 120 ? "end" : sx(statVisible) < 120 ? "start" : "middle"}
            fontSize={12}
            fontWeight={600}
            fill="#0F172A"
          >
            {statLabel ?? `统计量 = ${fmtTick(Math.round(statVisible * 1000) / 1000)}`}
          </text>
        </g>
      ) : null}
      {statOff ? (
        <text x={(stat as number) > 0 ? W - PAD_R - 4 : PAD_L + 4} y={PAD_T + 18} textAnchor={(stat as number) > 0 ? "end" : "start"} fontSize={12} fill="#0F172A">
          统计量超出显示范围 {(stat as number) > 0 ? "→" : "←"}
        </text>
      ) : null}
    </svg>
  );
}
