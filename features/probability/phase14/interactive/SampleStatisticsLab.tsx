"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, RotateCcw, Sparkles, X } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed } from "../utils/random";
import { deviationTable, fmt, histogram, summarize } from "../utils/statistics";

const DEFAULT_DATA = [98, 99, 100, 101, 102, 99, 100, 101, 100, 100];
const MIN_SIZE = 2;
const MAX_SIZE = 50;
const GEN_MU = 100;
const GEN_SIGMA = 1.2;

interface Entry {
  id: number;
  text: string;
}

function toEntries(values: readonly number[], startId: number): Entry[] {
  return values.map((v, i) => ({ id: startId + i, text: String(v) }));
}

function randomLengths(count: number): number[] {
  const rng = createRng(randomSeed());
  return Array.from({ length: count }, () => Math.round(normal(GEN_MU, GEN_SIGMA, rng) * 10) / 10);
}

function parseValue(text: string): number | null {
  if (text.trim() === "") return null;
  const v = Number(text);
  return Number.isFinite(v) ? v : null;
}

/** 第 73 课：生产质量统计实验室 */
export function SampleStatisticsLab() {
  const [entries, setEntries] = useState<Entry[]>(() => toEntries(DEFAULT_DATA, 1));
  const [nextId, setNextId] = useState(DEFAULT_DATA.length + 1);
  const [draft, setDraft] = useState("100.5");

  const values = useMemo(
    () => entries.map((e) => parseValue(e.text)).filter((v): v is number => v !== null),
    [entries],
  );
  const invalidCount = entries.length - values.length;
  const stats = useMemo(() => summarize(values), [values]);
  const rows = useMemo(() => deviationTable(values), [values]);

  const scatterData = rows.map((r) => ({ index: r.index, value: r.value }));
  const devData = rows.map((r) => ({ label: `#${r.index}`, deviation: r.deviation, squared: r.squared }));

  const histData = useMemo(() => {
    if (values.length === 0) return [];
    const range = stats.max - stats.min;
    const width = range <= 12 ? (range <= 3 ? 0.5 : 1) : range / 10;
    const lo = Math.floor(stats.min / width) * width - width / 2;
    const hi = Math.ceil(stats.max / width) * width + width / 2;
    const bins = Math.max(1, Math.round((hi - lo) / width));
    return histogram(values, lo, hi, bins).map((b) => ({ center: fmt(b.center, width < 1 ? 2 : 1), count: b.count }));
  }, [values, stats.min, stats.max]);

  function updateEntry(id: number, text: string) {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, text } : e)));
  }

  function removeEntry(id: number) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  function addEntry() {
    const v = parseValue(draft);
    if (v === null || entries.length >= MAX_SIZE) return;
    setEntries((prev) => [...prev, { id: nextId, text: String(v) }]);
    setNextId((id) => id + 1);
  }

  function resize(count: number) {
    const target = Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.floor(count)));
    if (target <= entries.length) {
      setEntries((prev) => prev.slice(0, target));
      return;
    }
    const extra = randomLengths(target - entries.length);
    setEntries((prev) => [...prev, ...toEntries(extra, nextId)]);
    setNextId((id) => id + extra.length);
  }

  function regenerate() {
    const count = Math.max(MIN_SIZE, entries.length);
    setEntries(toEntries(randomLengths(count), nextId));
    setNextId((id) => id + count);
  }

  function reset() {
    setEntries(toEntries(DEFAULT_DATA, nextId));
    setNextId((id) => id + DEFAULT_DATA.length);
  }

  const n = stats.n;
  const hasVariance = n >= 2;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        下面每个输入框就是一件被检测产品的长度（mm）。你可以修改、删除、添加数据，或一键生成随机数据；所有统计量和图表都会根据当前数据实时重新计算。
      </Notice>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">产品长度数据（共 {entries.length} 件）</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={regenerate}>
              <Sparkles className="h-4 w-4" />
              一键生成随机数据
            </ActionButton>
            <ActionButton onClick={reset}>
              <RotateCcw className="h-4 w-4" />
              恢复示例数据
            </ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
          {entries.map((entry, i) => {
            const invalid = parseValue(entry.text) === null;
            return (
              <div
                key={entry.id}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 ${invalid ? "border-[#FCA5A5] bg-[#FEF2F2]" : "border-[#E2E8F0] bg-[#F8FAFC]"}`}
              >
                <span className="w-7 shrink-0 text-xs text-[#94A3B8]">x{i + 1}</span>
                <input
                  type="number"
                  step={0.1}
                  inputMode="decimal"
                  aria-label={`第 ${i + 1} 件产品长度`}
                  value={entry.text}
                  onChange={(e) => updateEntry(entry.id, e.target.value)}
                  className="w-full min-w-0 bg-transparent py-1 text-sm tabular-nums text-[#0F172A] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={`删除第 ${i + 1} 件`}
                  onClick={() => removeEntry(entry.id)}
                  className="rounded p-1 text-[#94A3B8] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end gap-3 border-t border-[#F1F5F9] pt-3">
          <label className="text-sm text-[#334155]">
            新产品长度（mm）
            <input
              type="number"
              step={0.1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addEntry();
              }}
              className="mt-1 block w-32 rounded-lg border border-[#CBD5E1] px-3 py-2 tabular-nums focus:border-[#2563EB] focus:outline-none"
            />
          </label>
          <ActionButton onClick={addEntry} disabled={parseValue(draft) === null || entries.length >= MAX_SIZE}>
            <Plus className="h-4 w-4" />
            添加
          </ActionButton>
          <label className="w-full text-sm text-[#334155] sm:w-auto sm:min-w-[220px] sm:flex-1">
            样本数量：<span className="font-semibold text-[#2563EB]">{entries.length}</span> 件（拖动增减，新增的为随机数据）
            <input
              type="range"
              min={MIN_SIZE}
              max={MAX_SIZE}
              value={Math.max(MIN_SIZE, entries.length)}
              onChange={(e) => resize(Number(e.target.value))}
              className="mt-2 w-full"
            />
          </label>
        </div>
        {invalidCount > 0 ? <Notice tone="red">有 {invalidCount} 个输入不是有效数字，已暂时排除在计算之外。</Notice> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="样本数量 n" value={n} />
        <StatCard label="样本均值 x̄" value={n > 0 ? `${fmt(stats.mean, 3)}` : "—"} tone="blue" hint="mm" />
        <StatCard label="样本方差 s²" value={hasVariance ? fmt(stats.variance, 4) : "—"} tone="blue" hint="mm²" />
        <StatCard label="样本标准差 s" value={hasVariance ? fmt(stats.std, 4) : "—"} tone="green" hint="mm" />
        <StatCard label="最大值" value={n > 0 ? fmt(stats.max, 2) : "—"} hint="mm" />
        <StatCard label="最小值" value={n > 0 ? fmt(stats.min, 2) : "—"} hint="mm" />
      </div>
      {!hasVariance ? <Notice tone="orange">样本方差需要至少 2 个数据（分母 n − 1 不能为 0）。</Notice> : null}

      {n > 0 ? (
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm leading-8 text-[#334155]">
          <p className="font-semibold text-[#0F172A]">用当前数据逐步计算</p>
          <p>
            <RichText
              text={`① 样本均值：$\\bar x=\\dfrac{${fmt(stats.mean * n, 2)}}{${n}}=${fmt(stats.mean, 4)}$`}
            />
          </p>
          <p>
            <RichText text={`② 离差平方和：$\\sum (x_i-\\bar x)^2=${fmt(stats.sumSq, 4)}$`} />
          </p>
          {hasVariance ? (
            <>
              <p>
                <RichText text={`③ 样本方差：$s^2=\\dfrac{${fmt(stats.sumSq, 4)}}{${n}-1}=${fmt(stats.variance, 4)}$`} />
              </p>
              <p>
                <RichText text={`④ 样本标准差：$s=\\sqrt{${fmt(stats.variance, 4)}}=${fmt(stats.std, 4)}\\ \\text{mm}$`} />
              </p>
              <p className="text-xs text-[#64748B]">
                <RichText
                  text={`对比：若错误地除以 $n$，得到 $${fmt(stats.sumSq, 4)}/${n}=${fmt(stats.sumSq / n, 4)}$，会比 $s^2$ 小。`}
                />
              </p>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">产品长度散点图（虚线为样本均值）</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" dataKey="index" name="产品编号" allowDecimals={false} domain={[0, "dataMax + 1"]} tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis type="number" dataKey="value" name="长度" domain={["auto", "auto"]} tick={{ fontSize: 10, fill: "#64748B" }} />
                <Tooltip formatter={(v) => fmt(Number(v), 2)} />
                {n > 0 ? (
                  <ReferenceLine y={stats.mean} stroke="#F97316" strokeDasharray="5 4" label={{ value: `x̄=${fmt(stats.mean, 2)}`, fill: "#F97316", fontSize: 11, position: "insideTopRight" }} />
                ) : null}
                <Scatter data={scatterData} fill="#2563EB" isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">数据分布直方图</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histData} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64748B" }} />
                <Tooltip />
                <Bar dataKey="count" name="件数" fill="#93C5FD" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">偏差与偏差平方展示图</p>
        <p className="mb-2 text-xs text-[#64748B]">浅色柱为偏差 xᵢ − x̄（有正有负，总和为 0）；深色柱为偏差平方（全部非负，相加得到离差平方和）。</p>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={devData} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748B" }} />
              <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
              <Tooltip formatter={(v) => fmt(Number(v), 4)} />
              <Legend />
              <ReferenceLine y={0} stroke="#94A3B8" />
              <Bar dataKey="deviation" name="偏差 xᵢ − x̄" fill="#BFDBFE" isAnimationActive={false}>
                {devData.map((d) => (
                  <Cell key={d.label} fill={d.deviation < 0 ? "#FDBA74" : "#93C5FD"} />
                ))}
              </Bar>
              <Bar dataKey="squared" name="偏差平方 (xᵢ − x̄)²" fill="#2563EB" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[420px] text-left text-sm tabular-nums">
          <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
            <tr>
              <th className="px-3 py-2">i</th>
              <th className="px-3 py-2">xᵢ（mm）</th>
              <th className="px-3 py-2">xᵢ − x̄</th>
              <th className="px-3 py-2">(xᵢ − x̄)²</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.index} className="border-t border-[#F1F5F9]">
                <td className="px-3 py-1.5 text-[#94A3B8]">{r.index}</td>
                <td className="px-3 py-1.5">{fmt(r.value, 2)}</td>
                <td className="px-3 py-1.5">{fmt(r.deviation, 4)}</td>
                <td className="px-3 py-1.5">{fmt(r.squared, 4)}</td>
              </tr>
            ))}
            {n > 0 ? (
              <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC] font-semibold">
                <td className="px-3 py-2">合计</td>
                <td className="px-3 py-2">{fmt(stats.mean * n, 2)}</td>
                <td className="px-3 py-2">{fmt(rows.reduce((s, r) => s + r.deviation, 0), 4)}</td>
                <td className="px-3 py-2">{fmt(stats.sumSq, 4)}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
