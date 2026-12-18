"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import {
  binomialCdfExact,
  binomialExactPk,
  binomialMean,
  binomialNormalApprox,
  binomialSd,
  binomialSurvivalExact,
  compareBinomialNormal,
  normalApproxWarning,
} from "../utils/binomial-normal";
import { fmt, fmtPct } from "../utils/statistics";

type Mode = "leq" | "geq" | "eq";

/** 第 68 课：二项分布与正态近似实验室 */
export function BinomialNormalLab() {
  const [n, setN] = useState(1000);
  const [pPct, setPPct] = useState(95);
  const [k, setK] = useState(930);
  const [mode, setMode] = useState<Mode>("leq");
  const [computed, setComputed] = useState(false);

  const p = pPct / 100;
  const kClamped = Math.min(Math.max(0, Math.round(k)), n);
  const mu = binomialMean(n, p);
  const sd = binomialSd(n, p);
  const warn = normalApproxWarning(n, p);

  const chart = useMemo(() => compareBinomialNormal(n, p), [n, p]);

  const exact =
    mode === "leq"
      ? binomialCdfExact(n, p, kClamped)
      : mode === "geq"
        ? binomialSurvivalExact(n, p, kClamped)
        : binomialExactPk(n, p, kClamped);

  const approx =
    mode === "leq"
      ? binomialNormalApprox(n, p, kClamped, "leq", true)
      : mode === "geq"
        ? binomialNormalApprox(n, p, kClamped, "geq", true)
        : binomialNormalApprox(n, p, kClamped, "eq", true);

  const approxNoCC =
    mode === "leq"
      ? binomialNormalApprox(n, p, kClamped, "leq", false)
      : mode === "geq"
        ? binomialNormalApprox(n, p, kClamped, "geq", false)
        : binomialNormalApprox(n, p, kClamped, "eq", false);

  const err = Math.abs(approx - exact);
  const modeLabel = mode === "leq" ? `P(X≤${kClamped})` : mode === "geq" ? `P(X≥${kClamped})` : `P(X=${kClamped})`;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        精确二项概率用对数域与递推求和计算，不会用正态近似冒充。正态曲线仅作对照，并默认启用连续性修正（±0.5）。
      </Notice>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm text-[#334155]">
          生产总数 n（10–10000）
          <input
            type="range"
            min={10}
            max={10000}
            step={10}
            value={n}
            onChange={(e) => {
              const nn = Number(e.target.value);
              setN(nn);
              setK((prev) => Math.min(prev, nn));
              setComputed(false);
            }}
            className="mt-1 w-full"
          />
          <input
            type="number"
            min={10}
            max={10000}
            value={n}
            onChange={(e) => {
              const nn = Math.min(10000, Math.max(10, Math.round(Number(e.target.value) || 10)));
              setN(nn);
              setK((prev) => Math.min(prev, nn));
              setComputed(false);
            }}
            className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2 py-1 tabular-nums"
          />
        </label>
        <label className="text-sm text-[#334155]">
          单件合格概率 p（%）
          <input
            type="range"
            min={1}
            max={99}
            value={pPct}
            onChange={(e) => {
              setPPct(Number(e.target.value));
              setComputed(false);
            }}
            className="mt-1 w-full"
          />
          <span className="tabular-nums text-[#2563EB]">{fmt(p, 2)}</span>
        </label>
        <label className="text-sm text-[#334155]">
          目标合格数量 k（0–n）
          <input
            type="range"
            min={0}
            max={n}
            value={kClamped}
            onChange={(e) => {
              setK(Number(e.target.value));
              setComputed(false);
            }}
            className="mt-1 w-full"
          />
          <input
            type="number"
            min={0}
            max={n}
            value={kClamped}
            onChange={(e) => {
              setK(Math.min(n, Math.max(0, Math.round(Number(e.target.value) || 0))));
              setComputed(false);
            }}
            className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2 py-1 tabular-nums"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <ActionButton
          variant="primary"
          onClick={() => {
            setMode("leq");
            setComputed(true);
          }}
        >
          计算 P(X≤k)
        </ActionButton>
        <ActionButton
          variant="primary"
          onClick={() => {
            setMode("geq");
            setComputed(true);
          }}
        >
          计算 P(X≥k)
        </ActionButton>
        <ActionButton
          variant="primary"
          onClick={() => {
            setMode("eq");
            setComputed(true);
          }}
        >
          计算 P(X=k)
        </ActionButton>
        {([
          [1000, 95, 930],
          [100, 50, 45],
          [50, 10, 2],
        ] as const).map(([nn, pp, kk]) => (
          <Chip
            key={`${nn}-${pp}-${kk}`}
            active={n === nn && pPct === pp && kClamped === kk}
            onClick={() => {
              setN(nn);
              setPPct(pp);
              setK(kk);
              setComputed(false);
            }}
          >
            预设 n={nn}, p={pp}%, k={kk}
          </Chip>
        ))}
      </div>

      {warn ? <Notice tone="orange">{warn}</Notice> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="理论期望 np" value={fmt(mu, 2)} tone="blue" />
        <StatCard label="理论标准差 √[np(1−p)]" value={fmt(sd, 3)} tone="blue" />
        <StatCard label="当前查询" value={modeLabel} tone="slate" />
        <StatCard label="正态近似误差 |近似−精确|" value={computed ? fmt(err, 6) : "—"} tone="orange" />
      </div>

      {computed ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="精确二项概率" value={fmtPct(exact, 4)} tone="green" hint="真实算法，非近似" />
          <StatCard label="正态近似（含连续性修正）" value={fmtPct(approx, 4)} tone="blue" />
          <StatCard label="正态近似（无修正，对照）" value={fmtPct(approxNoCC, 4)} tone="slate" />
        </div>
      ) : (
        <p className="text-sm text-[#64748B]">点击上方三个计算按钮之一，显示精确值与近似值对照。</p>
      )}

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">二项概率柱状图 vs 正态近似</p>
        <p className="mb-2 text-xs text-[#64748B]">蓝柱：精确 P(X=k)；橙线：正态密度；绿点线：连续性修正后的点质量近似</p>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chart} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="k" tick={{ fontSize: 10, fill: "#64748B" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
              <Tooltip formatter={(v) => (v === undefined ? "—" : fmt(Number(v), 6))} />
              <Legend />
              <ReferenceLine x={mu} stroke="#64748B" strokeDasharray="4 4" />
              {computed ? <ReferenceLine x={kClamped} stroke="#DC2626" strokeWidth={2} /> : null}
              <Bar dataKey="exact" name="精确 PMF" fill="#93C5FD" isAnimationActive={false} />
              <Line type="monotone" dataKey="density" name="正态密度" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="approx" name="连续修正点质量" stroke="#16A34A" strokeDasharray="4 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
