"use client";

import { useId, useMemo } from "react";

interface DensityTailCurveProps {
  /** 密度函数（x ≥ 0），例如 F 或 χ² 分布 */
  pdf: (x: number) => number;
  /** 横轴上限（下限固定为 0） */
  xMax: number;
  /** 检验统计量 */
  stat?: number | null;
  /** 右尾临界值：统计量 ≥ critical 时拒绝 */
  critical?: number | null;
  /** 叠加的模拟直方图（频率密度） */
  histogram?: { lo: number; hi: number; density: number }[];
  statLabel?: string;
  height?: number;
  ariaLabel: string;
}

const W = 640;
const PAD_L = 16;
const PAD_R = 16;
const PAD_T = 22;
const PAD_B = 34;
const SAMPLES = 260;

function round2(v: number) {
  return Math.round(v * 100) / 100;
}

function tick(v: number) {
  return String(Math.round(v * 100) / 100);
}

/** 右偏分布（F、χ²）的密度曲线：红色拒绝域、蓝色 P 值尾部、黑色统计量（纯 SVG，实时计算） */
export function DensityTailCurve({ pdf, xMax, stat = null, critical = null, histogram, statLabel, height = 250, ariaLabel }: DensityTailCurveProps) {
  const clipId = useId();
  const H = height;
  const points = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i <= SAMPLES; i += 1) {
      const x = (xMax * i) / SAMPLES;
      const y = pdf(Math.max(x, xMax * 1e-4));
      out.push([x, Number.isFinite(y) ? y : 0]);
    }
    return out;
  }, [pdf, xMax]);

  const curveMax = Math.max(...points.slice(2).map((p) => p[1]));
  const histMax = histogram ? Math.max(0, ...histogram.map((b) => b.density)) : 0;
  const yMax = Math.max(curveMax, histMax) * 1.12 || 1;
  // 坐标取两位小数：服务端与浏览器的浮点末位可能不同，否则会出现水合不一致
  const sx = (x: number) => round2(PAD_L + (x / xMax) * (W - PAD_L - PAD_R));
  const sy = (y: number) => round2(H - PAD_B - (Math.min(y, yMax) / yMax) * (H - PAD_T - PAD_B));
  const baseY = sy(0);

  const area = (a: number) => {
    const lo = Math.max(0, a);
    if (!(lo < xMax)) return "";
    const steps = 80;
    let d = `M${sx(lo).toFixed(2)},${baseY.toFixed(2)}`;
    for (let i = 0; i <= steps; i += 1) {
      const x = lo + ((xMax - lo) * i) / steps;
      const y = pdf(Math.max(x, xMax * 1e-4));
      d += ` L${sx(x).toFixed(2)},${sy(Number.isFinite(y) ? y : 0).toFixed(2)}`;
    }
    return `${d} L${sx(xMax).toFixed(2)},${baseY.toFixed(2)} Z`;
  };

  const line = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${sx(x).toFixed(2)},${sy(y).toFixed(2)}`).join(" ");
  const step = xMax > 40 ? 10 : xMax > 16 ? 4 : xMax > 8 ? 2 : 1;
  const ticks: number[] = [];
  for (let t = 0; t <= xMax + 1e-9; t += step) ticks.push(t);
  const statFinite = stat !== null && Number.isFinite(stat) ? stat : null;
  const statVisible = statFinite !== null && statFinite <= xMax ? statFinite : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      <defs>
        <clipPath id={clipId}>
          <rect x={PAD_L} y={0} width={W - PAD_L - PAD_R} height={H} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="#FFFFFF" />
      <g clipPath={`url(#${clipId})`}>
        {histogram?.map((b, i) => (
          <rect
            key={`h${i}`}
            x={sx(b.lo)}
            y={sy(b.density)}
            width={Math.max(0, sx(b.hi) - sx(b.lo) - 1)}
            height={Math.max(0, baseY - sy(b.density))}
            fill="#CBD5E1"
            opacity={0.8}
          />
        ))}
        {critical !== null && Number.isFinite(critical) ? <path d={area(critical)} fill="#FCA5A5" opacity={0.55} /> : null}
        {statFinite !== null ? <path d={area(statFinite)} fill="#2563EB" opacity={0.35} /> : null}
        <path d={line} fill="none" stroke="#1D4ED8" strokeWidth={2.2} />
      </g>
      <line x1={PAD_L} y1={baseY} x2={W - PAD_R} y2={baseY} stroke="#94A3B8" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={sx(t)} y1={baseY} x2={sx(t)} y2={baseY + 4} stroke="#94A3B8" />
          <text x={sx(t)} y={baseY + 16} textAnchor="middle" fontSize={11} fill="#64748B">
            {tick(t)}
          </text>
        </g>
      ))}
      {critical !== null && Number.isFinite(critical) && critical <= xMax ? (
        <g>
          <line x1={sx(critical)} y1={PAD_T} x2={sx(critical)} y2={baseY} stroke="#DC2626" strokeDasharray="5 4" strokeWidth={1.5} />
          <text x={sx(critical)} y={PAD_T - 6} textAnchor="middle" fontSize={11} fill="#DC2626">
            临界值 {tick(critical)}
          </text>
        </g>
      ) : null}
      {statVisible !== null ? (
        <g>
          <line x1={sx(statVisible)} y1={PAD_T + 8} x2={sx(statVisible)} y2={baseY} stroke="#0F172A" strokeWidth={2.2} />
          <circle cx={sx(statVisible)} cy={baseY} r={4.5} fill="#0F172A" />
          <text
            x={sx(statVisible)}
            y={PAD_T + 22}
            textAnchor={sx(statVisible) > W - 140 ? "end" : sx(statVisible) < 100 ? "start" : "middle"}
            fontSize={12}
            fontWeight={600}
            fill="#0F172A"
          >
            {statLabel ?? `统计量 = ${tick(statVisible)}`}
          </text>
        </g>
      ) : null}
      {statFinite !== null && statVisible === null ? (
        <text x={W - PAD_R - 4} y={PAD_T + 22} textAnchor="end" fontSize={12} fontWeight={600} fill="#0F172A">
          {statLabel ?? "统计量"}（超出显示范围 →）
        </text>
      ) : null}
    </svg>
  );
}
