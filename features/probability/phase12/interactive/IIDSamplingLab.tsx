"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { RotateCcw, Sparkles } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import {
  batchStats,
  fmt,
  generateProductLengths,
  histogram,
  mean,
  populationStd,
  randomSeed,
} from "../utils/statistics";

type Mode = "iid" | "drift";

/** 第 64 课：IID 生产样本实验室 */
export function IIDSamplingLab() {
  const [mode, setMode] = useState<Mode>("iid");
  const [seed, setSeed] = useState(64001);
  const mu = 100;
  const sigma = 2;

  const lengths1000 = useMemo(() => generateProductLengths(1000, mu, sigma, mode, seed, 6), [mode, seed]);
  const lengths100 = lengths1000.slice(0, 100);

  const scatter100 = lengths100.map((y, i) => ({ x: i + 1, y }));
  const scatter1000 = useMemo(
    () =>
      lengths1000
        .map((y, i) => ({ x: i + 1, y }))
        .filter((_, i) => i % 5 === 0 || i < 50),
    [lengths1000],
  );

  const batches = useMemo(() => batchStats(lengths1000, 100), [lengths1000]);

  const histEarly = useMemo(() => histogram(lengths1000.slice(0, 250), 92, 112, 16), [lengths1000]);
  const histLate = useMemo(() => histogram(lengths1000.slice(750), 92, 112, 16), [lengths1000]);
  const histCompare = histEarly.map((b, i) => ({
    center: b.center,
    early: b.count,
    late: histLate[i]?.count ?? 0,
  }));

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        <Chip active={mode === "iid"} onClick={() => setMode("iid")}>
          环境 A：独立同分布（IID）
        </Chip>
        <Chip active={mode === "drift"} onClick={() => setMode("drift")}>
          环境 B：非同分布（温度漂移）
        </Chip>
        <ActionButton variant="primary" onClick={() => setSeed(randomSeed())}>
          <Sparkles className="h-4 w-4" />
          重新生成
        </ActionButton>
        <ActionButton
          onClick={() => {
            setMode("iid");
            setSeed(64001);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="前 100 件均值" value={`${fmt(mean(lengths100), 3)} mm`} tone="blue" />
        <StatCard label="前 100 件标准差" value={`${fmt(populationStd(lengths100), 3)} mm`} tone="slate" />
        <StatCard label="全部 1000 件均值" value={`${fmt(mean(lengths1000), 3)} mm`} tone="blue" />
        <StatCard label="全部 1000 件标准差" value={`${fmt(populationStd(lengths1000), 3)} mm`} tone="slate" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">100 件产品散点图</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：产品序号；纵轴：长度（mm）</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" dataKey="x" name="序号" tick={{ fontSize: 11, fill: "#64748B" }} domain={[1, 100]} />
                <YAxis type="number" dataKey="y" name="长度" tick={{ fontSize: 11, fill: "#64748B" }} domain={[92, 112]} unit=" mm" />
                <ZAxis range={[40, 40]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={(v) => (v === undefined ? "—" : `${fmt(Number(v), 2)} mm`)} />
                <Scatter data={scatter100} fill="#2563EB" isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">1000 件产品散点图（抽稀显示）</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：产品序号；纵轴：长度（mm）。漂移模式下可见均值抬升。</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" dataKey="x" name="序号" tick={{ fontSize: 11, fill: "#64748B" }} domain={[1, 1000]} />
                <YAxis type="number" dataKey="y" name="长度" tick={{ fontSize: 11, fill: "#64748B" }} domain={[92, 112]} unit=" mm" />
                <ZAxis range={[28, 28]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={(v) => (v === undefined ? "—" : `${fmt(Number(v), 2)} mm`)} />
                <Scatter data={scatter1000} fill={mode === "iid" ? "#2563EB" : "#EA580C"} isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">早期批次 vs 晚期批次直方图</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：长度（mm）；纵轴：频数。比较第 1–250 件与第 751–1000 件。</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histCompare} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 0)} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="early" name="早期批次" fill="#93C5FD" isAnimationActive={false} />
                <Bar dataKey="late" name="晚期批次" fill="#FDBA74" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">每批 100 件的均值与标准差</p>
          <div className="max-h-[260px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white text-xs text-[#64748B]">
                <tr>
                  <th className="px-2 py-1">批次</th>
                  <th className="px-2 py-1">件数</th>
                  <th className="px-2 py-1">均值 (mm)</th>
                  <th className="px-2 py-1">标准差 (mm)</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.batch} className="border-t border-[#F1F5F9]">
                    <td className="px-2 py-1.5">第 {b.batch} 批</td>
                    <td className="px-2 py-1.5 tabular-nums">{b.count}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmt(b.mean, 3)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmt(b.std, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Notice>
        IID = 独立 + 同分布，两个条件缺一不可。环境 B 中每件产品仍可近似独立，但均值随温度漂移，破坏了「同分布」，批次均值会系统性偏移。
      </Notice>
    </div>
  );
}
