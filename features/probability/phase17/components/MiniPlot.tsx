"use client";

import { useId } from "react";

/**
 * 通用 SVG 坐标图：散点、曲线、置信带、参考线、阴影区域。
 * 所有坐标保留两位小数，保证服务端渲染与浏览器结果一致。
 */

export interface PlotPoint {
  x: number;
  y: number;
  color?: string;
  hollow?: boolean;
  r?: number;
  label?: string;
}

export interface PlotCurve {
  /** 函数曲线（按 x 轴范围采样） */
  f?: (x: number) => number;
  /** 或直接给出折线点 */
  pts?: { x: number; y: number }[];
  color: string;
  dash?: string;
  width?: number;
}

export interface PlotBand {
  lower: (x: number) => number;
  upper: (x: number) => number;
  color: string;
  opacity?: number;
}

export interface MiniPlotProps {
  points?: PlotPoint[];
  curves?: PlotCurve[];
  bands?: PlotBand[];
  hLines?: { y: number; color: string; dash?: string; label?: string }[];
  vLines?: { x: number; color: string; dash?: string; label?: string }[];
  shades?: { x0: number; x1: number; color: string; label?: string }[];
  xDomain?: [number, number];
  yDomain?: [number, number];
  xLabel?: string;
  yLabel?: string;
  ariaLabel: string;
  width?: number;
  height?: number;
  /** 画 y = x 参考线（QQ 图用） */
  diagonal?: boolean;
}

export const r2 = (v: number) => Math.round(v * 100) / 100;

export function niceTicks(lo: number, hi: number, count = 5): number[] {
  const span = hi - lo;
  if (!(span > 0) || !Number.isFinite(span)) return [lo];
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const start = Math.ceil(lo / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let t = start; t <= hi + step * 1e-9; t += step) ticks.push(Math.round(t / step) * step);
  return ticks;
}

export function tickText(t: number, ticks: number[]): string {
  const step = ticks.length > 1 ? Math.abs(ticks[1] - ticks[0]) : 1;
  const digits = step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step)));
  const v = Math.round(t * 10 ** digits) / 10 ** digits;
  return (v === 0 ? 0 : v).toFixed(digits);
}

export function paddedDomain(values: number[], pad = 0.08): [number, number] {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) return [0, 1];
  const lo = Math.min(...finite);
  const hi = Math.max(...finite);
  const span = hi - lo || Math.max(1, Math.abs(hi) * 0.2);
  return [lo - span * pad, hi + span * pad];
}

export function MiniPlot({
  points = [],
  curves = [],
  bands = [],
  hLines = [],
  vLines = [],
  shades = [],
  xDomain,
  yDomain,
  xLabel,
  yLabel,
  ariaLabel,
  width = 520,
  height = 280,
  diagonal = false,
}: MiniPlotProps) {
  const PAD = { l: 50, r: 14, t: 14, b: xLabel ? 40 : 26 };
  const [x0, x1] = xDomain ?? paddedDomain(points.map((p) => p.x));
  const [y0, y1] = yDomain ?? paddedDomain([...points.map((p) => p.y), ...hLines.map((h) => h.y)]);
  const sx = (x: number) => r2(PAD.l + ((x - x0) / (x1 - x0)) * (width - PAD.l - PAD.r));
  const sy = (y: number) => r2(height - PAD.b - ((y - y0) / (y1 - y0)) * (height - PAD.t - PAD.b));
  const clampY = (y: number) => Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), y));
  const xTicks = niceTicks(x0, x1);
  const yTicks = niceTicks(y0, y1);
  const N = 120;
  const xs = Array.from({ length: N + 1 }, (_, i) => x0 + ((x1 - x0) * i) / N);
  const clipId = `mini-clip-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const curvePath = (c: PlotCurve) => {
    const pts = c.pts ?? xs.map((x) => ({ x, y: c.f ? c.f(x) : Number.NaN }));
    let d = "";
    let pen = false;
    for (const p of pts) {
      if (!Number.isFinite(p.y)) {
        pen = false;
        continue;
      }
      d += `${pen ? "L" : "M"}${sx(p.x)},${sy(clampY(p.y))} `;
      pen = true;
    }
    return d;
  };

  const bandPath = (b: PlotBand) => {
    const up = xs.map((x) => `${sx(x)},${sy(clampY(b.upper(x)))}`);
    const lo = [...xs].reverse().map((x) => `${sx(x)},${sy(clampY(b.lower(x)))}`);
    return `M${up.join(" L")} L${lo.join(" L")} Z`;
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full select-none" role="img" aria-label={ariaLabel}>
      <defs>
        <clipPath id={clipId}>
          <rect x={PAD.l} y={PAD.t} width={width - PAD.l - PAD.r} height={height - PAD.t - PAD.b} />
        </clipPath>
      </defs>
      <rect x={PAD.l} y={PAD.t} width={width - PAD.l - PAD.r} height={height - PAD.t - PAD.b} fill="#F8FAFC" />
      {shades.map((s) => (
        <g key={`s${s.x0}-${s.x1}`} clipPath={`url(#${clipId})`}>
          <rect x={sx(s.x0)} y={PAD.t} width={Math.max(0, sx(s.x1) - sx(s.x0))} height={height - PAD.t - PAD.b} fill={s.color} />
          {s.label ? (
            <text x={sx((s.x0 + s.x1) / 2)} y={PAD.t + 14} textAnchor="middle" fontSize={10} fill="#9A3412">
              {s.label}
            </text>
          ) : null}
        </g>
      ))}
      {xTicks.map((t) => (
        <g key={`x${t}`}>
          <line x1={sx(t)} x2={sx(t)} y1={PAD.t} y2={height - PAD.b} stroke="#E2E8F0" />
          <text x={sx(t)} y={height - PAD.b + 14} textAnchor="middle" fontSize={10} fill="#64748B">
            {tickText(t, xTicks)}
          </text>
        </g>
      ))}
      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={PAD.l} x2={width - PAD.r} y1={sy(t)} y2={sy(t)} stroke="#E2E8F0" />
          <text x={PAD.l - 5} y={sy(t) + 3.5} textAnchor="end" fontSize={10} fill="#64748B">
            {tickText(t, yTicks)}
          </text>
        </g>
      ))}
      {xLabel ? (
        <text x={(width + PAD.l) / 2} y={height - 6} textAnchor="middle" fontSize={11} fill="#334155">
          {xLabel}
        </text>
      ) : null}
      {yLabel ? (
        <text x={12} y={(height - PAD.b) / 2} textAnchor="middle" fontSize={11} fill="#334155" transform={`rotate(-90 12 ${(height - PAD.b) / 2})`}>
          {yLabel}
        </text>
      ) : null}
      <g clipPath={`url(#${clipId})`}>
        {bands.map((b, i) => (
          <path key={`b${i}`} d={bandPath(b)} fill={b.color} fillOpacity={b.opacity ?? 0.18} stroke="none" />
        ))}
        {diagonal ? <line x1={sx(Math.max(x0, y0))} y1={sy(Math.max(x0, y0))} x2={sx(Math.min(x1, y1))} y2={sy(Math.min(x1, y1))} stroke="#94A3B8" strokeDasharray="5 4" /> : null}
        {hLines.map((h) => (
          <g key={`h${h.y}-${h.color}`}>
            <line x1={PAD.l} x2={width - PAD.r} y1={sy(h.y)} y2={sy(h.y)} stroke={h.color} strokeDasharray={h.dash} strokeWidth={1.4} />
            {h.label ? (
              <text x={width - PAD.r - 4} y={sy(h.y) - 4} textAnchor="end" fontSize={10} fill={h.color}>
                {h.label}
              </text>
            ) : null}
          </g>
        ))}
        {vLines.map((v) => (
          <g key={`v${v.x}-${v.color}`}>
            <line x1={sx(v.x)} x2={sx(v.x)} y1={PAD.t} y2={height - PAD.b} stroke={v.color} strokeDasharray={v.dash} strokeWidth={1.4} />
            {v.label ? (
              <text x={sx(v.x) + 4} y={PAD.t + 12} fontSize={10} fill={v.color}>
                {v.label}
              </text>
            ) : null}
          </g>
        ))}
        {curves.map((c, i) => (
          <path key={`c${i}`} d={curvePath(c)} fill="none" stroke={c.color} strokeWidth={c.width ?? 2} strokeDasharray={c.dash} />
        ))}
        {points.map((p, i) => (
          <circle
            key={`p${i}`}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={p.r ?? 4}
            fill={p.hollow ? "#FFFFFF" : (p.color ?? "#2563EB")}
            fillOpacity={p.hollow ? 1 : 0.85}
            stroke={p.hollow ? (p.color ?? "#2563EB") : "#FFFFFF"}
            strokeWidth={p.hollow ? 1.8 : 1}
          >
            {p.label ? <title>{p.label}</title> : null}
          </circle>
        ))}
      </g>
    </svg>
  );
}
