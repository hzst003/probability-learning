"use client";

import { useMemo } from "react";
import type { BivariateNormalParams } from "../utils/bivariate";
import { DEFAULT_PASS_RECT, densityGrid, sanitizeParams } from "../utils/bivariate";

export interface DensityHeatmapProps {
  params: Partial<BivariateNormalParams>;
  showPassRegion?: boolean;
  passRect?: { a: number; b: number; c: number; d: number };
  width?: number;
  height?: number;
  nx?: number;
  ny?: number;
  ariaLabel?: string;
}

function heatColor(t: number): string {
  const u = Math.max(0, Math.min(1, t));
  // 浅蓝 → 深蓝（浅色实验室风格）
  const r = Math.round(239 - u * 180);
  const g = Math.round(246 - u * 140);
  const b = Math.round(255 - u * 40);
  return `rgb(${r},${g},${b})`;
}

/** SVG 二维密度热力图；合格矩形用半透明描边标出 */
export function DensityHeatmap({
  params,
  showPassRegion = true,
  passRect = DEFAULT_PASS_RECT,
  width = 520,
  height = 360,
  nx = 36,
  ny = 36,
  ariaLabel = "联合密度热力图",
}: DensityHeatmapProps) {
  const p = sanitizeParams(params);
  const grid = useMemo(() => densityGrid(p, { nx, ny, kSigma: 3.2 }), [p.muX, p.muY, p.sigmaX, p.sigmaY, p.rho, nx, ny]);

  const margin = { left: 52, right: 16, top: 16, bottom: 44 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const xMin = grid.xs[0];
  const xMax = grid.xs[grid.xs.length - 1];
  const yMin = grid.ys[0];
  const yMax = grid.ys[grid.ys.length - 1];

  const sx = (x: number) => margin.left + ((x - xMin) / (xMax - xMin || 1)) * plotW;
  const sy = (y: number) => margin.top + ((yMax - y) / (yMax - yMin || 1)) * plotH;
  const cellW = plotW / Math.max(1, grid.xs.length - 1);
  const cellH = plotH / Math.max(1, grid.ys.length - 1);

  const xTicks = [xMin, p.muX, xMax];
  const yTicks = [yMin, p.muY, yMax];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full max-w-full" role="img" aria-label={ariaLabel}>
      <rect x={0} y={0} width={width} height={height} fill="#FFFFFF" />
      {grid.ys.map((y, j) =>
        grid.xs.map((x, i) => {
          if (i >= grid.xs.length - 1 || j >= grid.ys.length - 1) {
            return null;
          }
          const z = grid.z[j][i];
          const t = grid.zMax > 0 ? z / grid.zMax : 0;
          return (
            <rect
              key={`c-${i}-${j}`}
              x={sx(x)}
              y={sy(grid.ys[j + 1])}
              width={cellW + 0.5}
              height={cellH + 0.5}
              fill={heatColor(t)}
            />
          );
        }),
      )}
      {showPassRegion ? (
        <rect
          x={sx(Math.min(passRect.a, passRect.b))}
          y={sy(Math.max(passRect.c, passRect.d))}
          width={Math.abs(sx(passRect.b) - sx(passRect.a))}
          height={Math.abs(sy(passRect.d) - sy(passRect.c))}
          fill="#16A34A"
          fillOpacity={0.18}
          stroke="#16A34A"
          strokeWidth={1.5}
        />
      ) : null}
      {/* 坐标轴 */}
      <line x1={margin.left} y1={margin.top + plotH} x2={margin.left + plotW} y2={margin.top + plotH} stroke="#94A3B8" />
      <line x1={margin.left} y1={margin.top} x2={margin.left} y2={margin.top + plotH} stroke="#94A3B8" />
      {xTicks.map((t) => (
        <g key={`xt-${t}`}>
          <line x1={sx(t)} y1={margin.top + plotH} x2={sx(t)} y2={margin.top + plotH + 4} stroke="#64748B" />
          <text x={sx(t)} y={margin.top + plotH + 18} textAnchor="middle" fill="#64748B" fontSize={11}>
            {t.toFixed(1)}
          </text>
        </g>
      ))}
      {yTicks.map((t) => (
        <g key={`yt-${t}`}>
          <line x1={margin.left - 4} y1={sy(t)} x2={margin.left} y2={sy(t)} stroke="#64748B" />
          <text x={margin.left - 8} y={sy(t) + 4} textAnchor="end" fill="#64748B" fontSize={11}>
            {t.toFixed(1)}
          </text>
        </g>
      ))}
      <text x={margin.left + plotW / 2} y={height - 8} textAnchor="middle" fill="#475569" fontSize={12}>
        长度 X（mm）
      </text>
      <text
        x={14}
        y={margin.top + plotH / 2}
        textAnchor="middle"
        fill="#475569"
        fontSize={12}
        transform={`rotate(-90 14 ${margin.top + plotH / 2})`}
      >
        宽度 Y（mm）
      </text>
    </svg>
  );
}
