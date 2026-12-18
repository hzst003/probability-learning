"use client";

interface NumberLineProps {
  lower: number;
  center: number;
  upper: number;
  /** 数轴显示范围 */
  domain: [number, number];
  /** 可选：参照值（例如教学中的真实均值） */
  reference?: number | null;
  referenceLabel?: string;
  unit?: string;
}

function fx(v: number, d = 3) {
  return Number.isFinite(v) ? v.toFixed(d) : "—";
}

/** 第 77 课：下限 —— 样本均值 —— 上限 的数轴 */
export function IntervalNumberLine({ lower, center, upper, domain, reference = null, referenceLabel = "参照值", unit = "mm" }: NumberLineProps) {
  const W = 640;
  const H = 120;
  const L = 24;
  const R = W - 24;
  const [d0, d1] = domain;
  const sx = (v: number) => L + ((Math.min(d1, Math.max(d0, v)) - d0) / (d1 - d0)) * (R - L);
  const y = 62;
  const ticks = 8;
  const clippedLeft = lower < d0;
  const clippedRight = upper > d1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`置信区间 ${fx(lower)} 到 ${fx(upper)}`}>
      <line x1={L} y1={y} x2={R} y2={y} stroke="#CBD5E1" strokeWidth={2} />
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const v = d0 + ((d1 - d0) * i) / ticks;
        return (
          <g key={i}>
            <line x1={sx(v)} y1={y - 4} x2={sx(v)} y2={y + 4} stroke="#94A3B8" />
            <text x={sx(v)} y={y + 36} textAnchor="middle" fontSize={11} fill="#94A3B8">
              {fx(v, 2)}
            </text>
          </g>
        );
      })}
      <line x1={sx(lower)} y1={y} x2={sx(upper)} y2={y} stroke="#2563EB" strokeWidth={8} strokeLinecap="round" opacity={0.85} />
      <line x1={sx(lower)} y1={y - 14} x2={sx(lower)} y2={y + 14} stroke="#1D4ED8" strokeWidth={2.5} />
      <line x1={sx(upper)} y1={y - 14} x2={sx(upper)} y2={y + 14} stroke="#1D4ED8" strokeWidth={2.5} />
      <circle cx={sx(center)} cy={y} r={7} fill="#F97316" stroke="#FFFFFF" strokeWidth={2} />
      <text x={sx(lower)} y={y - 20} textAnchor="middle" fontSize={12} fontWeight={600} fill="#1D4ED8">
        {clippedLeft ? "← " : ""}下限 {fx(lower)}
      </text>
      <text x={sx(upper)} y={y - 20} textAnchor="middle" fontSize={12} fontWeight={600} fill="#1D4ED8">
        上限 {fx(upper)}
        {clippedRight ? " →" : ""}
      </text>
      <text x={sx(center)} y={y + 22} textAnchor="middle" fontSize={12} fontWeight={600} fill="#C2410C">
        x̄ = {fx(center)} {unit}
      </text>
      {reference !== null && Number.isFinite(reference) ? (
        <g>
          <line x1={sx(reference)} y1={10} x2={sx(reference)} y2={y + 8} stroke="#16A34A" strokeDasharray="4 3" strokeWidth={1.5} />
          <text x={sx(reference)} y={10} textAnchor="middle" fontSize={11} fill="#16A34A">
            {referenceLabel}
          </text>
        </g>
      ) : null}
    </svg>
  );
}

export interface StackInterval {
  trial: number;
  lower: number;
  upper: number;
  xbar: number;
  covers: boolean;
}

interface IntervalStackProps {
  intervals: readonly StackInterval[];
  mu: number;
  domain: [number, number];
  ariaLabel: string;
}

/** 第 78 课：多条置信区间横向排列 + 真实均值参考线；覆盖为蓝色，未覆盖为红色 */
export function IntervalStack({ intervals, mu, domain, ariaLabel }: IntervalStackProps) {
  const W = 640;
  const rowH = intervals.length > 60 ? 4 : intervals.length > 30 ? 6 : 9;
  const top = 22;
  const H = top + intervals.length * rowH + 30;
  const L = 16;
  const R = W - 16;
  const [d0, d1] = domain;
  const sx = (v: number) => L + ((Math.min(d1, Math.max(d0, v)) - d0) / (d1 - d0)) * (R - L);
  const ticks = 8;
  const stroke = Math.max(1.5, rowH * 0.55);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      <rect x={0} y={0} width={W} height={H} fill="#FFFFFF" />
      {intervals.map((iv, i) => {
        const y = top + i * rowH + rowH / 2;
        const color = iv.covers ? "#2563EB" : "#DC2626";
        return (
          <g key={iv.trial}>
            <line x1={sx(iv.lower)} y1={y} x2={sx(iv.upper)} y2={y} stroke={color} strokeWidth={stroke} strokeLinecap="round" opacity={iv.covers ? 0.75 : 0.95} />
            {rowH >= 6 ? <circle cx={sx(iv.xbar)} cy={y} r={Math.min(3, rowH / 2.5)} fill="#0F172A" opacity={0.6} /> : null}
          </g>
        );
      })}
      <line x1={sx(mu)} y1={top - 8} x2={sx(mu)} y2={H - 26} stroke="#16A34A" strokeWidth={2} />
      <text x={sx(mu)} y={top - 10} textAnchor="middle" fontSize={11} fontWeight={600} fill="#16A34A">
        真实均值 μ = {mu}
      </text>
      <line x1={L} y1={H - 26} x2={R} y2={H - 26} stroke="#94A3B8" />
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const v = d0 + ((d1 - d0) * i) / ticks;
        return (
          <g key={i}>
            <line x1={sx(v)} y1={H - 26} x2={sx(v)} y2={H - 22} stroke="#94A3B8" />
            <text x={sx(v)} y={H - 10} textAnchor="middle" fontSize={11} fill="#64748B">
              {v.toFixed(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
