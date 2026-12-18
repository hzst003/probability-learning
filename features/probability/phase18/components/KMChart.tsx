"use client";

import type { KMResult, SurvivalRecord } from "../utils/survival-analysis";
import { survivalAt } from "../utils/survival-analysis";

export interface ExtraCurve {
  label: string;
  color: string;
  dash?: string;
  /** 阶梯顶点（右连续） */
  steps?: { time: number; survival: number }[];
  /** 或连续函数 */
  f?: (t: number) => number;
}

interface KMChartProps {
  km: KMResult;
  records: readonly SurvivalRecord[];
  /** 只画到第几个时间点（逐步绘制动画），默认全部 */
  revealTime?: number;
  queryTime?: number | null;
  extra?: ExtraCurve[];
  xMax?: number;
  ariaLabel?: string;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Kaplan–Meier 阶梯生存曲线：红点 = 故障（曲线下降处），“+” = 右删失 */
export function KMChart({ km, records, revealTime = Infinity, queryTime = null, extra = [], xMax, ariaLabel = "Kaplan-Meier 生存曲线" }: KMChartProps) {
  const W = 720;
  const H = 320;
  const left = 50;
  const right = 16;
  const top = 16;
  const bottom = 40;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const maxT = xMax ?? Math.max(10, km.maxTime * 1.08);
  const x = (t: number) => r2(left + (Math.min(Math.max(t, 0), maxT) / maxT) * plotW);
  const y = (s: number) => r2(top + (1 - s) * plotH);
  const step = 10 ** Math.floor(Math.log10(maxT / 5));
  const tickStep = [1, 2, 5, 10].map((m) => m * step).find((s) => maxT / s <= 7) ?? step * 10;
  const xTicks: number[] = [];
  for (let t = 0; t <= maxT + 1e-9; t += tickStep) xTicks.push(Math.round(t * 1000) / 1000);
  const limit = Math.min(revealTime, km.maxTime);

  let d = `M${x(0)},${y(1)}`;
  let S = 1;
  km.steps.slice(1).forEach((s) => {
    if (s.time > limit) return;
    d += ` L${x(s.time)},${y(S)} L${x(s.time)},${y(s.survival)}`;
    S = s.survival;
  });
  d += ` L${x(limit)},${y(S)}`;

  const extraPaths = extra.map((c) => {
    if (c.steps) {
      let p = `M${x(0)},${y(c.steps[0]?.survival ?? 1)}`;
      let prev = c.steps[0]?.survival ?? 1;
      c.steps.slice(1).forEach((s) => {
        p += ` L${x(s.time)},${y(prev)} L${x(s.time)},${y(s.survival)}`;
        prev = s.survival;
      });
      p += ` L${x(maxT)},${y(prev)}`;
      return p;
    }
    const pts = Array.from({ length: 121 }, (_, i) => {
      const t = (maxT * i) / 120;
      return `${i === 0 ? "M" : "L"}${x(t)},${y(Math.max(0, Math.min(1, c.f ? c.f(t) : 1)))}`;
    });
    return pts.join(" ");
  });

  const events = km.rows.filter((r) => r.events > 0 && r.time <= limit);
  const censors = records.filter((r) => !r.event && r.time <= limit);
  const qS = queryTime !== null ? survivalAt(km, queryTime) : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      {[0, 0.25, 0.5, 0.75, 1].map((s) => (
        <g key={s}>
          <line x1={left} x2={W - right} y1={y(s)} y2={y(s)} stroke={s === 0.5 ? "#CBD5E1" : "#F1F5F9"} strokeDasharray={s === 0.5 ? "5 4" : undefined} />
          <text x={left - 6} y={y(s) + 4} textAnchor="end" fontSize={11} fill="#64748B">
            {s.toFixed(2)}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top + plotH} y2={top + plotH + 4} stroke="#94A3B8" />
          <text x={x(t)} y={top + plotH + 16} textAnchor="middle" fontSize={11} fill="#64748B">
            {t}
          </text>
        </g>
      ))}
      <line x1={left} x2={left} y1={top} y2={top + plotH} stroke="#94A3B8" />
      <line x1={left} x2={W - right} y1={top + plotH} y2={top + plotH} stroke="#94A3B8" />
      <text x={W - right} y={H - 4} textAnchor="end" fontSize={11} fill="#64748B">
        运行时间 t（小时）
      </text>
      <text x={14} y={top + plotH / 2} fontSize={11} fill="#64748B" transform={`rotate(-90 14 ${top + plotH / 2})`} textAnchor="middle">
        生存概率 Ŝ(t)
      </text>
      {extra.map((c, i) => (
        <path key={c.label} d={extraPaths[i]} fill="none" stroke={c.color} strokeWidth={1.8} strokeDasharray={c.dash} />
      ))}
      <path d={d} fill="none" stroke="#2563EB" strokeWidth={2.4} />
      {events.map((r) => (
        <circle key={`e-${r.time}`} cx={x(r.time)} cy={y(r.survival)} r={4} fill="#DC2626">
          <title>{`t = ${r.time}：${r.events} 台故障，风险集 ${r.atRisk} 台，Ŝ = ${r.survival.toFixed(4)}`}</title>
        </circle>
      ))}
      {censors.map((r, i) => {
        const s = survivalAt(km, r.time) ?? 0;
        return (
          <g key={`c-${r.id}-${i}`}>
            <line x1={x(r.time)} x2={x(r.time)} y1={y(s) - 7} y2={y(s) + 7} stroke="#F59E0B" strokeWidth={2} />
            <line x1={x(r.time) - 5} x2={x(r.time) + 5} y1={y(s)} y2={y(s)} stroke="#F59E0B" strokeWidth={2} />
          </g>
        );
      })}
      {km.median !== null && km.median <= limit ? (
        <g>
          <line x1={x(km.median)} x2={x(km.median)} y1={y(0.5)} y2={top + plotH} stroke="#7C3AED" strokeDasharray="4 3" />
          <text x={x(km.median) + 4} y={top + plotH - 6} fontSize={11} fill="#7C3AED">
            中位 {km.median}
          </text>
        </g>
      ) : null}
      {queryTime !== null && queryTime >= 0 && queryTime <= maxT ? (
        <g>
          <line x1={x(queryTime)} x2={x(queryTime)} y1={top} y2={top + plotH} stroke="#16A34A" strokeDasharray="3 3" />
          {qS !== null ? <circle cx={x(queryTime)} cy={y(qS)} r={5} fill="white" stroke="#16A34A" strokeWidth={2} /> : null}
        </g>
      ) : null}
    </svg>
  );
}
