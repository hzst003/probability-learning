"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, RotateCcw, Shuffle } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { ProductGridCanvas } from "../components/ProductGridCanvas";
import { createRng, randomSeed } from "../utils/random";
import {
  compareMethods,
  DEFAULT_SHIFT_SIZES,
  drawSample,
  generateShiftPopulation,
  METHOD_LABELS,
  populationMean,
  proportionalAllocation,
  SHIFTS,
  shiftComposition,
  type SamplingMethod,
  type ShiftId,
  type ShiftSizes,
} from "../utils/sampling";
import { fmt, fmtPct, mean } from "../utils/statistics";

const BATCH_SIZE = 100;
const COMPARE_REPS = 300;
const MAX_SHIFT = 8000;
const METHODS: SamplingMethod[] = ["simple", "systematic", "stratified", "cluster"];

const METHOD_TIPS: Record<SamplingMethod, string> = {
  simple: "从全部产品中直接随机抽取，每件产品被抽中的机会相同。",
  systematic: "先算间隔 k = ⌊N/n⌋，在 1～k 中随机选起点，然后每隔 k 件抽一件。",
  stratified: "先按班次分层，再按各班次产量占比分配样本量，每层内部简单随机抽样。",
  cluster: `每 ${BATCH_SIZE} 件为一个生产批次，随机选出若干批次，被选批次全部检测。`,
};

function clampSize(raw: string, lo: number, hi: number): number {
  const v = Math.floor(Number(raw));
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}

/** 第 72 课：抽样方法对比实验室 */
export function SamplingMethodsLab() {
  const [sizes, setSizes] = useState<ShiftSizes>({ ...DEFAULT_SHIFT_SIZES });
  const [n, setN] = useState(100);
  const [method, setMethod] = useState<SamplingMethod>("stratified");
  const [drawSeed, setDrawSeed] = useState<number | null>(null);
  const [compareSeed, setCompareSeed] = useState<number | null>(null);

  const pop = useMemo(() => generateShiftPopulation(sizes, BATCH_SIZE, 72001), [sizes]);
  const N = pop.products.length;
  const nEff = Math.min(n, N);
  const trueMean = useMemo(() => populationMean(pop.products), [pop]);

  const draw = useMemo(
    () => (drawSeed === null || N === 0 ? null : drawSample(pop, method, nEff, createRng(drawSeed))),
    [drawSeed, pop, method, nEff, N],
  );
  const indices = useMemo(() => draw?.indices ?? [], [draw]);
  const sampleValues = useMemo(() => indices.map((i) => pop.products[i].length), [indices, pop]);
  const sampleMean = mean(sampleValues);
  const composition = useMemo(() => shiftComposition(pop, indices), [pop, indices]);

  const colors = useMemo(() => {
    const shiftInfo = Object.fromEntries(SHIFTS.map((s) => [s.id, s])) as Record<ShiftId, (typeof SHIFTS)[number]>;
    const arr = pop.products.map((p) => shiftInfo[p.shift].light);
    for (const i of indices) arr[i] = shiftInfo[pop.products[i].shift].color;
    return arr;
  }, [pop, indices]);

  const shiftRows = SHIFTS.map((shift, k) => {
    const popCount = pop.groups[k].length;
    const sampled = composition[k];
    const values = indices.filter((i) => pop.products[i].shift === shift.id).map((i) => pop.products[i].length);
    return {
      shift,
      popCount,
      popShare: N > 0 ? popCount / N : 0,
      sampled,
      sampleShare: indices.length > 0 ? sampled / indices.length : 0,
      ratio: popCount > 0 ? sampled / popCount : 0,
      mean: mean(values),
    };
  });

  const plannedAllocation = proportionalAllocation(
    pop.groups.map((g) => g.length),
    nEff,
  );

  const compositionChart = shiftRows.map((row) => ({
    name: row.shift.label,
    population: row.popShare,
    sample: row.sampleShare,
  }));

  const comparison = useMemo(
    () => (compareSeed === null || N === 0 ? [] : compareMethods(pop, nEff, COMPARE_REPS, compareSeed)),
    [compareSeed, pop, nEff, N],
  );

  function updateSize(id: ShiftId, raw: string) {
    setSizes((prev) => ({ ...prev, [id]: clampSize(raw, 0, MAX_SHIFT) }));
    setDrawSeed(null);
    setCompareSeed(null);
  }

  function chooseMethod(m: SamplingMethod) {
    setMethod(m);
    setDrawSeed(randomSeed());
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        三个班次的设备状态略有不同：上午班产品平均偏长、晚班平均偏短。所以如果样本里某个班次太多或太少，样本平均长度就会被“带偏”。每个方块是一件产品，浅色为未抽中，深色为被抽中（颜色表示所属班次）。
      </Notice>

      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {METHODS.map((m) => (
            <Chip key={m} active={method === m} onClick={() => chooseMethod(m)}>
              {METHOD_LABELS[m]}
            </Chip>
          ))}
        </div>
        <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm text-[#334155]">
          <span className="font-semibold text-[#2563EB]">{METHOD_LABELS[method]}：</span>
          {METHOD_TIPS[method]}
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SHIFTS.map((shift) => (
            <label key={shift.id} className="text-sm text-[#334155]">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm" style={{ background: shift.color }} />
                {shift.label}产量（件）
              </span>
              <input
                type="number"
                min={0}
                max={MAX_SHIFT}
                step={100}
                value={sizes[shift.id]}
                onChange={(e) => updateSize(shift.id, e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 tabular-nums focus:border-[#2563EB] focus:outline-none"
              />
            </label>
          ))}
          <label className="text-sm text-[#334155]">
            抽样数量 n（件）
            <input
              type="number"
              min={1}
              max={2000}
              value={n}
              onChange={(e) => {
                setN(clampSize(e.target.value, 1, 2000));
                setDrawSeed(null);
                setCompareSeed(null);
              }}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 tabular-nums focus:border-[#2563EB] focus:outline-none"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton variant="primary" onClick={() => setDrawSeed(randomSeed())} disabled={N === 0}>
            <Shuffle className="h-4 w-4" />
            执行随机抽样
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSizes({ ...DEFAULT_SHIFT_SIZES });
              setN(100);
              setMethod("stratified");
              setDrawSeed(null);
              setCompareSeed(null);
            }}
          >
            <RotateCcw className="h-4 w-4" />
            恢复默认
          </ActionButton>
        </div>
        {N === 0 ? <Notice tone="red">三个班次产量都为 0，请至少给一个班次设置产量。</Notice> : null}
        {n > N && N > 0 ? <Notice tone="orange">抽样数量超过总体数量，已按 n = N = {N} 处理。</Notice> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="总体数量 N" value={`${N.toLocaleString()} 件`} />
        <StatCard
          label="实际样本数量"
          value={draw ? `${indices.length} 件` : "未抽样"}
          tone="blue"
          hint={method === "cluster" ? "整群抽样按整批检测，件数可能与 n 不同" : `目标 n = ${nEff}`}
        />
        <StatCard label="样本平均长度 x̄" value={draw ? `${fmt(sampleMean, 3)} mm` : "—"} tone="blue" />
        <StatCard
          label="总体真实平均长度 μ"
          value={`${fmt(trueMean, 3)} mm`}
          tone="green"
          hint={draw ? `误差 x̄ − μ = ${fmt(sampleMean - trueMean, 3)} mm` : "教学模拟中可见"}
        />
      </div>

      {draw ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#334155]">
          {draw.method === "systematic" ? (
            <p>
              抽样间隔 k = ⌊{N} / {nEff}⌋ = <strong>{draw.interval}</strong>，随机起点为第 <strong>{draw.start}</strong> 件，依次抽取第 {draw.start}、
              {(draw.start ?? 0) + (draw.interval ?? 0)}、{(draw.start ?? 0) + 2 * (draw.interval ?? 0)}… 件。
            </p>
          ) : null}
          {draw.method === "stratified" && draw.allocation ? (
            <p>
              按比例分配：
              {SHIFTS.map((s, k) => `${s.label} ${draw.allocation?.[k] ?? 0} 件`).join("，")}（合计 {indices.length} 件）。
            </p>
          ) : null}
          {draw.method === "cluster" && draw.clusters ? (
            <p>
              共 {pop.batches.length} 个批次，随机选中 {draw.clusters.length} 个：
              {draw.clusters
                .slice(0, 20)
                .map((c) => `#${c + 1}（${SHIFTS.find((s) => s.id === pop.batchShift[c])?.label ?? ""}）`)
                .join("、")}
              {draw.clusters.length > 20 ? " …" : ""}
            </p>
          ) : null}
          {draw.method === "simple" ? <p>从 {N} 件中无放回随机抽取 {indices.length} 件，每件被抽中的概率都是 {fmtPct(indices.length / N, 2)}。</p> : null}
        </div>
      ) : null}

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">全天生产的产品（按生产顺序排列）</p>
          <div className="flex flex-wrap gap-3 text-xs text-[#64748B]">
            {SHIFTS.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded-sm" style={{ background: s.color }} />
                {s.label}
              </span>
            ))}
          </div>
        </div>
        {N > 0 ? (
          <ProductGridCanvas colors={colors} ariaLabel={`总体 ${N} 件产品，${indices.length} 件被抽中`} />
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white lg:col-span-3">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
              <tr>
                <th className="px-3 py-2">班次</th>
                <th className="px-3 py-2">总数</th>
                <th className="px-3 py-2">总体占比</th>
                <th className="px-3 py-2">按比例应抽</th>
                <th className="px-3 py-2">实际抽中</th>
                <th className="px-3 py-2">样本占比</th>
                <th className="px-3 py-2">抽样比例</th>
                <th className="px-3 py-2">本班样本均值</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {shiftRows.map((row, k) => (
                <tr key={row.shift.id} className="border-t border-[#F1F5F9]">
                  <td className="px-3 py-2 font-medium" style={{ color: row.shift.color }}>
                    {row.shift.label}
                  </td>
                  <td className="px-3 py-2">{row.popCount}</td>
                  <td className="px-3 py-2">{fmtPct(row.popShare)}</td>
                  <td className="px-3 py-2">{plannedAllocation[k]}</td>
                  <td className="px-3 py-2 font-semibold">{draw ? row.sampled : "—"}</td>
                  <td className="px-3 py-2">{draw ? fmtPct(row.sampleShare) : "—"}</td>
                  <td className="px-3 py-2">{draw ? fmtPct(row.ratio, 2) : "—"}</td>
                  <td className="px-3 py-2">{draw && row.sampled > 0 ? fmt(row.mean, 2) : "—"}</td>
                </tr>
              ))}
              <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC] font-semibold">
                <td className="px-3 py-2">合计</td>
                <td className="px-3 py-2">{N}</td>
                <td className="px-3 py-2">100%</td>
                <td className="px-3 py-2">{plannedAllocation.reduce((s, v) => s + v, 0)}</td>
                <td className="px-3 py-2">{draw ? indices.length : "—"}</td>
                <td className="px-3 py-2">{draw ? "100%" : "—"}</td>
                <td className="px-3 py-2">{draw && N > 0 ? fmtPct(indices.length / N, 2) : "—"}</td>
                <td className="px-3 py-2">{draw ? fmt(sampleMean, 2) : "—"}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 lg:col-span-2">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">样本构成图：总体占比 vs 样本占比</p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compositionChart} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v: number) => fmtPct(v, 0)} />
                <Tooltip formatter={(v) => fmtPct(Number(v))} />
                <Legend />
                <Bar dataKey="population" name="总体占比" fill="#CBD5E1" isAnimationActive={false} />
                <Bar dataKey="sample" name="样本占比" fill="#2563EB" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">比较四种方法（各重复 {COMPARE_REPS} 次）</p>
            <p className="text-xs text-[#64748B]">样本均值的标准差越小，估计越稳定；构成偏差越小，样本越有代表性。</p>
          </div>
          <ActionButton variant="primary" onClick={() => setCompareSeed(randomSeed())} disabled={N === 0}>
            <BarChart3 className="h-4 w-4" />
            {compareSeed === null ? "运行方法对比" : "重新对比"}
          </ActionButton>
        </div>
        {comparison.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">方法</th>
                    <th className="px-3 py-2">平均样本量</th>
                    <th className="px-3 py-2">样本均值的平均</th>
                    <th className="px-3 py-2">样本均值标准差</th>
                    <th className="px-3 py-2">平均构成偏差</th>
                    <th className="px-3 py-2">缺少某班次的比例</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {comparison.map((row) => (
                    <tr key={row.method} className={`border-t border-[#F1F5F9] ${row.method === method ? "bg-[#EFF6FF]" : ""}`}>
                      <td className="px-3 py-2 font-medium">{row.label}</td>
                      <td className="px-3 py-2">{fmt(row.avgSize, 1)}</td>
                      <td className="px-3 py-2">{fmt(row.meanOfMeans, 3)}</td>
                      <td className="px-3 py-2">{fmt(row.sdOfMeans, 4)}</td>
                      <td className="px-3 py-2">{fmtPct(row.avgShareGap, 2)}</td>
                      <td className="px-3 py-2">{fmtPct(row.missingShiftRate, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparison} margin={{ top: 8, right: 8, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                  <Tooltip formatter={(v) => `${fmt(Number(v), 4)} mm`} />
                  <Legend />
                  <Bar dataKey="sdOfMeans" name="样本均值标准差（mm）" fill="#2563EB" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] px-4 py-6 text-center text-sm text-[#64748B]">点击「运行方法对比」查看结果</p>
        )}
      </div>

      <Notice tone="orange">
        分层抽样能保证每个班次都按比例得到代表；简单随机抽样虽然“公平”，但也可能因为随机波动出现样本构成不均衡。整群抽样省时省力，但一个批次内的产品往往很相似，同样件数下估计波动通常更大。
      </Notice>
    </div>
  );
}
