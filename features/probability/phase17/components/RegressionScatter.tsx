"use client";

import { useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { niceTicks, paddedDomain, r2, tickText } from "./MiniPlot";

export interface DataPoint {
  id: number;
  x: number;
  y: number;
}

export interface ScatterPrediction {
  x: number;
  y: number;
  /** 95% 预测区间 */
  band?: [number, number] | null;
  extrapolation: boolean;
}

interface RegressionScatterProps {
  points: DataPoint[];
  onMove: (id: number, x: number, y: number) => void;
  onAdd?: (x: number, y: number) => void;
  /** 当前模型（直线或曲线） */
  curve?: ((x: number) => number) | null;
  curveColor?: string;
  curveLabel?: string;
  /** 用于对照的第二条线（例如最小二乘直线） */
  ghostCurve?: ((x: number) => number) | null;
  ghostLabel?: string;
  showResiduals?: boolean;
  showFitted?: boolean;
  /** 在残差线旁画出 e² 的正方形 */
  showSquares?: boolean;
  prediction?: ScatterPrediction | null;
  /** 观测范围外的区域加阴影，提示外推 */
  shadeOutside?: boolean;
  highlight?: ReadonlySet<number>;
  xLabel: string;
  yLabel: string;
  ariaLabel: string;
  /** 拖动 / 点击时数值保留的小数位数 */
  decimals?: number;
  /** 至少要包含的 y 值（例如 0），用于固定坐标范围 */
  includeY?: number[];
}

const W = 560;
const H = 380;
const PAD = { l: 52, r: 16, t: 16, b: 42 };

export function RegressionScatter({
  points,
  onMove,
  onAdd,
  curve,
  curveColor = "#F97316",
  curveLabel,
  ghostCurve,
  ghostLabel,
  showResiduals = true,
  showFitted = false,
  showSquares = false,
  prediction,
  shadeOutside = false,
  highlight,
  xLabel,
  yLabel,
  ariaLabel,
  decimals = 1,
  includeY = [],
}: RegressionScatterProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const clipId = `reg-clip-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [drag, setDrag] = useState<{ id: number; x: [number, number]; y: [number, number] } | null>(null);
  const round = (v: number) => Math.round(v * 10 ** decimals) / 10 ** decimals;

  const xsAll = [...points.map((p) => p.x), ...(prediction ? [prediction.x] : [])];
  const liveX = paddedDomain(xsAll, 0.1);
  const ysAll = [
    ...points.map((p) => p.y),
    ...includeY,
    ...(prediction ? [prediction.y, ...(prediction.band ?? [])] : []),
    ...(curve && points.length > 0 ? [curve(liveX[0]), curve(liveX[1])].filter((v) => Number.isFinite(v)) : []),
  ];
  const pointRange = paddedDomain(points.map((p) => p.y), 0.15);
  const pointSpan = pointRange[1] - pointRange[0];
  // 直线端点可能远离数据，限制纵轴最多扩展到数据范围的 1.5 倍，避免数据点被压扁
  const liveY = paddedDomain(
    ysAll.map((v) => Math.max(pointRange[0] - pointSpan * 1.5, Math.min(pointRange[1] + pointSpan * 1.5, v))),
    0.1,
  );
  const [x0, x1] = drag ? drag.x : liveX;
  const [y0, y1] = drag ? drag.y : liveY;
  const sx = (x: number) => r2(PAD.l + ((x - x0) / (x1 - x0)) * (W - PAD.l - PAD.r));
  const sy = (y: number) => r2(H - PAD.b - ((y - y0) / (y1 - y0)) * (H - PAD.t - PAD.b));
  const clampY = (y: number) => Math.max(y0 - (y1 - y0) * 2, Math.min(y1 + (y1 - y0) * 2, y));

  const toData = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const x = x0 + ((pt.x - PAD.l) / (W - PAD.l - PAD.r)) * (x1 - x0);
    const y = y0 + ((H - PAD.b - pt.y) / (H - PAD.t - PAD.b)) * (y1 - y0);
    return { x: round(Math.min(x1, Math.max(x0, x))), y: round(Math.min(y1, Math.max(y0, y))) };
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const d = toData(e);
    if (d) onMove(drag.id, d.x, d.y);
  };

  const N = 160;
  const path = (f: (x: number) => number) =>
    Array.from({ length: N + 1 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / N;
      return `${i === 0 ? "M" : "L"}${sx(x)},${sy(clampY(f(x)))}`;
    }).join(" ");

  const xTicks = niceTicks(x0, x1, 6);
  const yTicks = niceTicks(y0, y1, 6);
  const obsMin = points.length ? Math.min(...points.map((p) => p.x)) : 0;
  const obsMax = points.length ? Math.max(...points.map((p) => p.x)) : 0;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full touch-none select-none"
      role="img"
      aria-label={ariaLabel}
      onPointerMove={onPointerMove}
      onPointerUp={() => setDrag(null)}
      onPointerLeave={() => setDrag(null)}
      onPointerCancel={() => setDrag(null)}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
        </clipPath>
      </defs>
      <rect
        x={PAD.l}
        y={PAD.t}
        width={W - PAD.l - PAD.r}
        height={H - PAD.t - PAD.b}
        fill="#F8FAFC"
        onPointerDown={(e) => {
          if (!onAdd) return;
          const d = toData(e);
          if (d) onAdd(d.x, d.y);
        }}
        style={{ cursor: onAdd ? "crosshair" : "default" }}
      />
      <g pointerEvents="none">
        {shadeOutside && points.length > 1 ? (
          <g clipPath={`url(#${clipId})`}>
            {x0 < obsMin ? <rect x={sx(x0)} y={PAD.t} width={Math.max(0, sx(obsMin) - sx(x0))} height={H - PAD.t - PAD.b} fill="#FFEDD5" fillOpacity={0.6} /> : null}
            {x1 > obsMax ? <rect x={sx(obsMax)} y={PAD.t} width={Math.max(0, sx(x1) - sx(obsMax))} height={H - PAD.t - PAD.b} fill="#FFEDD5" fillOpacity={0.6} /> : null}
            {x1 > obsMax && sx(x1) - sx(obsMax) > 60 ? (
              <text x={(sx(obsMax) + sx(x1)) / 2} y={PAD.t + 14} textAnchor="middle" fontSize={11} fill="#9A3412">
                外推区域
              </text>
            ) : null}
          </g>
        ) : null}
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={PAD.t} y2={H - PAD.b} stroke="#E2E8F0" />
            <text x={sx(t)} y={H - PAD.b + 15} textAnchor="middle" fontSize={11} fill="#64748B">
              {tickText(t, xTicks)}
            </text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} stroke="#E2E8F0" />
            <text x={PAD.l - 6} y={sy(t) + 4} textAnchor="end" fontSize={11} fill="#64748B">
              {tickText(t, yTicks)}
            </text>
          </g>
        ))}
        <text x={(W + PAD.l) / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="#334155">
          {xLabel}
        </text>
        <text x={14} y={(H - PAD.b) / 2} textAnchor="middle" fontSize={12} fill="#334155" transform={`rotate(-90 14 ${(H - PAD.b) / 2})`}>
          {yLabel}
        </text>
        <g clipPath={`url(#${clipId})`}>
          {ghostCurve ? <path d={path(ghostCurve)} fill="none" stroke="#16A34A" strokeWidth={2} strokeDasharray="6 4" /> : null}
          {curve && showSquares
            ? points.map((p) => {
                const fy = curve(p.x);
                const side = Math.abs(sy(p.y) - sy(fy));
                const top = Math.min(sy(p.y), sy(fy));
                return <rect key={`sq${p.id}`} x={sx(p.x)} y={top} width={side} height={side} fill="#FCA5A5" fillOpacity={0.28} stroke="#F87171" strokeWidth={0.8} />;
              })
            : null}
          {curve ? <path d={path(curve)} fill="none" stroke={curveColor} strokeWidth={2.6} /> : null}
          {curve && showResiduals
            ? points.map((p) => (
                <line key={`r${p.id}`} x1={sx(p.x)} x2={sx(p.x)} y1={sy(p.y)} y2={sy(curve(p.x))} stroke="#DC2626" strokeWidth={1.5} strokeDasharray="3 2" />
              ))
            : null}
          {curve && showFitted
            ? points.map((p) => <circle key={`f${p.id}`} cx={sx(p.x)} cy={sy(curve(p.x))} r={4.5} fill="#FFFFFF" stroke={curveColor} strokeWidth={2} />)
            : null}
          {prediction ? (
            <g>
              {prediction.band ? (
                <line x1={sx(prediction.x)} x2={sx(prediction.x)} y1={sy(prediction.band[0])} y2={sy(prediction.band[1])} stroke="#7C3AED" strokeWidth={3} strokeOpacity={0.45} />
              ) : null}
              <line x1={sx(prediction.x)} x2={sx(prediction.x)} y1={sy(prediction.y)} y2={H - PAD.b} stroke="#7C3AED" strokeDasharray="4 3" />
              <line x1={PAD.l} x2={sx(prediction.x)} y1={sy(prediction.y)} y2={sy(prediction.y)} stroke="#7C3AED" strokeDasharray="4 3" />
              <rect
                x={sx(prediction.x) - 6}
                y={sy(prediction.y) - 6}
                width={12}
                height={12}
                transform={`rotate(45 ${sx(prediction.x)} ${sy(prediction.y)})`}
                fill={prediction.extrapolation ? "#F97316" : "#7C3AED"}
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            </g>
          ) : null}
        </g>
        {curveLabel ? (
          <text x={W - PAD.r - 6} y={PAD.t + 16} textAnchor="end" fontSize={11} fill={curveColor} fontWeight={600}>
            {curveLabel}
          </text>
        ) : null}
        {ghostLabel && ghostCurve ? (
          <text x={W - PAD.r - 6} y={PAD.t + 32} textAnchor="end" fontSize={11} fill="#16A34A" fontWeight={600}>
            {ghostLabel}
          </text>
        ) : null}
      </g>
      {points.map((p, i) => (
        <circle
          key={p.id}
          cx={sx(p.x)}
          cy={sy(p.y)}
          r={drag?.id === p.id ? 9 : 7}
          fill={highlight?.has(i) ? "#DC2626" : "#2563EB"}
          fillOpacity={0.88}
          stroke="#FFFFFF"
          strokeWidth={2}
          style={{ cursor: "grab" }}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture?.(e.pointerId);
            setDrag({ id: p.id, x: [x0, x1], y: [y0, y1] });
          }}
        >
          <title>{`第 ${i + 1} 个点：(${p.x}, ${p.y})`}</title>
        </circle>
      ))}
    </svg>
  );
}
