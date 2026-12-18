"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Minus, Plus, RotateCcw, Sparkles } from "lucide-react";
import { NumberField } from "../../phase07/components/NumberField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { GroupedHistogram } from "../charts/GroupedHistogram";
import { ProductScatter } from "../charts/ProductScatter";
import {
  MAX_LENGTH,
  MIN_LENGTH,
  addRandomError,
  deviations,
  fmt,
  fmtSigned,
  groupCounts,
  mean,
  populationVariance,
  reduceRandomError,
  resizeData,
  sanitizeLength,
  squaredDeviations,
} from "../utils/stats";

const SAMPLE_A = [99, 100, 101, 100, 100];
const SAMPLE_B = [95, 100, 105, 100, 100];
const COUNTS = [3, 5, 6, 8, 10] as const;
const COLOR_A = "#2563EB";
const COLOR_B = "#F97316";

interface LineStats {
  mean: number;
  devs: number[];
  squares: number[];
  variance: number;
}

function analyze(values: number[]): LineStats {
  const mu = mean(values);
  return { mean: mu, devs: deviations(values, mu), squares: squaredDeviations(values, mu), variance: populationVariance(values) };
}

function LineEditor({
  title,
  color,
  values,
  onChange,
  onMore,
  onLess,
}: {
  title: string;
  color: string;
  values: number[];
  onChange: (index: number, value: number) => void;
  onMore: () => void;
  onLess: () => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-block h-3 w-3 rounded-full" style={{ background: color }} />
        <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
        <div className="ml-auto flex gap-1.5">
          <button
            type="button"
            onClick={onMore}
            className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-1 text-xs font-medium text-[#991B1B] transition hover:border-[#DC2626]"
          >
            <Plus className="h-3.5 w-3.5" />
            增加随机误差
          </button>
          <button
            type="button"
            onClick={onLess}
            className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-1 text-xs font-medium text-[#166534] transition hover:border-[#16A34A]"
          >
            <Minus className="h-3.5 w-3.5" />
            减少随机误差
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {values.map((v, i) => (
          <NumberField
            key={i}
            label={`第 ${i + 1} 件（mm）`}
            value={v}
            min={MIN_LENGTH}
            max={MAX_LENGTH}
            onCommit={(n) => onChange(i, n)}
            rangeMessage={`请输入 ${MIN_LENGTH}~${MAX_LENGTH} 的数`}
          />
        ))}
      </div>
    </div>
  );
}

function StepTable({ title, color, values, stats }: { title: string; color: string; values: number[]; stats: LineStats }) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
        <span className="inline-block h-3 w-3 rounded-full" style={{ background: color }} />
        {title}：平均值 μ = {fmt(stats.mean, 2)} mm
      </p>
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[300px] text-left text-sm tabular-nums">
          <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
            <tr>
              <th className="px-3 py-2">产品</th>
              <th className="px-3 py-2">长度 xᵢ</th>
              <th className="px-3 py-2">偏差 xᵢ−μ</th>
              <th className="px-3 py-2">偏差平方</th>
            </tr>
          </thead>
          <tbody>
            {values.map((v, i) => (
              <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}>
                <td className="px-3 py-1.5">第 {i + 1} 件</td>
                <td className="px-3 py-1.5">{fmt(v, 2)}</td>
                <td className="px-3 py-1.5">{fmtSigned(stats.devs[i], 2)}</td>
                <td className="px-3 py-1.5 font-medium">{fmt(stats.squares[i], 3)}</td>
              </tr>
            ))}
            <tr className="bg-[#EFF6FF] font-semibold text-[#1E3A8A]">
              <td className="px-3 py-2" colSpan={2}>
                合计 / 方差 = 合计 ÷ {values.length}
              </td>
              <td className="px-3 py-2">{fmtSigned(stats.devs.reduce((s, d) => s + d, 0), 2)}</td>
              <td className="px-3 py-2">
                {fmt(stats.squares.reduce((s, d) => s + d, 0), 3)} → {fmt(stats.variance, 3)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** 第 44 课：生产线方差比较器 */
export function VarianceLab() {
  const [count, setCount] = useState<number>(5);
  const [target, setTarget] = useState(100);
  const [dataA, setDataA] = useState<number[]>(SAMPLE_A);
  const [dataB, setDataB] = useState<number[]>(SAMPLE_B);

  const a = useMemo(() => analyze(dataA), [dataA]);
  const b = useMemo(() => analyze(dataB), [dataB]);

  const all = [...dataA, ...dataB, target];
  const rangeLo = Math.min(...all);
  const rangeHi = Math.max(...all);
  const pad = Math.max(1, (rangeHi - rangeLo) * 0.15);
  const yDomain: [number, number] = [Math.floor(rangeLo - pad), Math.ceil(rangeHi + pad)];
  const groupWidth = Math.max(1, Math.ceil((Math.max(...dataA, ...dataB) - Math.min(...dataA, ...dataB)) / 12));
  const groups = useMemo(() => groupCounts([dataA, dataB], groupWidth), [dataA, dataB, groupWidth]);
  const squareRows = Array.from({ length: count }, (_, i) => ({ name: `第 ${i + 1} 件`, a: a.squares[i], b: b.squares[i] }));

  function changeCount(next: number) {
    setCount(next);
    setDataA((prev) => resizeData(prev, next, target));
    setDataB((prev) => resizeData(prev, next, target));
  }

  function loadSample() {
    setCount(5);
    setTarget(100);
    setDataA(SAMPLE_A);
    setDataB(SAMPLE_B);
  }

  function resetToTarget() {
    setDataA(Array.from({ length: count }, () => sanitizeLength(target)));
    setDataB(Array.from({ length: count }, () => sanitizeLength(target)));
  }

  function setValue(which: "A" | "B", index: number, value: number) {
    const setter = which === "A" ? setDataA : setDataB;
    setter((prev) => prev.map((v, i) => (i === index ? sanitizeLength(value) : v)));
  }

  let verdict: { tone: "green" | "orange" | "blue"; text: string };
  if (a.variance === b.variance) {
    verdict = {
      tone: "blue",
      text:
        a.variance === 0
          ? "两条生产线的方差都是 0：每条生产线内部的所有产品长度都完全相同，没有任何波动。"
          : "两条生产线的方差相等，波动程度相同。",
    };
  } else {
    const [bigName, bigVar, smallName, smallVar] = a.variance > b.variance ? ["A", a.variance, "B", b.variance] : ["B", b.variance, "A", a.variance];
    verdict = {
      tone: "orange",
      text:
        smallVar === 0
          ? `生产线 ${bigName} 的方差（${fmt(bigVar, 3)} mm²）大于生产线 ${smallName}（0）：${smallName} 的产品完全一致，${bigName} 的产品长度更分散。`
          : `生产线 ${bigName} 的方差 ${fmt(bigVar, 3)} mm² 是生产线 ${smallName}（${fmt(smallVar, 3)} mm²）的 ${fmt(bigVar / smallVar, 2)} 倍：${bigName} 的产品长度波动更大，${smallName} 更稳定。`,
    };
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0F172A]">每条生产线的产品数量</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="产品数量">
              {COUNTS.map((c) => (
                <Chip key={c} active={count === c} onClick={() => changeCount(c)}>
                  {c} 件
                </Chip>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <NumberField
              label="产品目标长度"
              value={target}
              min={MIN_LENGTH}
              max={MAX_LENGTH}
              onCommit={(v) => setTarget(sanitizeLength(v))}
              unit="mm"
              hint="目标长度只用于画灰色参考线和“重置数据”；方差永远围绕数据自己的平均值计算。"
              rangeMessage={`请输入 ${MIN_LENGTH}~${MAX_LENGTH} 的数`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={loadSample}>
              <Sparkles className="h-4 w-4" />
              使用示例数据
            </ActionButton>
            <ActionButton onClick={resetToTarget}>
              <RotateCcw className="h-4 w-4" />
              重置数据
            </ActionButton>
          </div>
          <p className="text-xs leading-5 text-[#64748B]">
            「重置数据」把两条生产线的所有产品都设为目标长度（此时方差为 0），然后可以自己修改数据；「增加／减少随机误差」会把每个数据到平均值的距离放大／缩小，并加入随机扰动。
          </p>
        </div>

        <div className="space-y-3">
          <LineEditor
            title="生产线 A 的测量数据"
            color={COLOR_A}
            values={dataA}
            onChange={(i, v) => setValue("A", i, v)}
            onMore={() => setDataA(addRandomError(dataA, Math.random))}
            onLess={() => setDataA(reduceRandomError(dataA))}
          />
          <LineEditor
            title="生产线 B 的测量数据"
            color={COLOR_B}
            values={dataB}
            onChange={(i, v) => setValue("B", i, v)}
            onMore={() => setDataB(addRandomError(dataB, Math.random))}
            onLess={() => setDataB(reduceRandomError(dataB))}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="生产线 A 平均值 μ_A" tone="blue" value={`${fmt(a.mean, 3)} mm`} />
        <StatCard label="生产线 B 平均值 μ_B" tone="orange" value={`${fmt(b.mean, 3)} mm`} />
        <StatCard label="生产线 A 方差 Var(A)" tone="blue" value={`${fmt(a.variance, 3)} mm²`} hint="偏差平方的平均值" />
        <StatCard label="生产线 B 方差 Var(B)" tone="orange" value={`${fmt(b.variance, 3)} mm²`} hint="偏差平方的平均值" />
      </div>
      <Notice tone={verdict.tone}>{verdict.text}</Notice>

      <div className="grid gap-4 lg:grid-cols-2">
        <StepTable title="生产线 A" color={COLOR_A} values={dataA} stats={a} />
        <StepTable title="生产线 B" color={COLOR_B} values={dataB} stats={b} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">① 两条生产线的数据散点图</p>
          <ProductScatter
            series={[
              { name: "生产线 A", color: COLOR_A, values: dataA },
              { name: "生产线 B", color: COLOR_B, values: dataB },
            ]}
            yDomain={yDomain}
            lines={[
              { y: a.mean, label: `A 平均 ${fmt(a.mean, 1)}`, color: COLOR_A, position: "insideTopLeft" },
              { y: b.mean, label: `B 平均 ${fmt(b.mean, 1)}`, color: COLOR_B, position: "insideBottomLeft" },
              { y: target, color: "#64748B", dashed: true },
            ]}
            ariaLabel="两条生产线产品长度散点图与平均值参考线"
            height={290}
          />
          <p className="text-xs text-[#64748B]">灰色虚线：目标长度 {fmt(target, 1)} mm。点离自己的平均值线越远，偏差越大。</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">② 两条生产线的数据分布图</p>
          <GroupedHistogram
            rows={groups}
            width={groupWidth}
            series={[
              { name: "生产线 A", color: COLOR_A },
              { name: "生产线 B", color: COLOR_B },
            ]}
            lines={[
              { x: a.mean, label: "μ_A", color: COLOR_A, position: "insideTopLeft" },
              { x: b.mean, label: "μ_B", color: COLOR_B, position: "insideTopRight" },
            ]}
            xTitle={`产品长度（mm，每组宽 ${groupWidth} mm）`}
            ariaLabel="两条生产线产品长度分布图与平均值参考线"
            height={290}
          />
          <p className="text-xs text-[#64748B]">柱子越集中在平均值线附近，方差越小；柱子向两侧散开，方差越大。</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">③ 偏差平方对比图（方差 = 这些柱子高度的平均值）</p>
        <div role="img" aria-label="两条生产线偏差平方对比图" className="w-full">
          <ResponsiveContainer width="100%" height={260} initialDimension={{ width: 640, height: 260 }}>
            <BarChart data={squareRows} margin={{ top: 14, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} interval={0} />
              <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={48} tickFormatter={(v: number) => fmt(v, 0)} label={{ value: "偏差平方（mm²）", angle: -90, position: "insideLeft", offset: 12, fontSize: 12, fill: "#64748B" }} />
              <Tooltip formatter={(value, name) => [`${fmt(Number(value), 3)} mm²`, String(name)]} cursor={{ fill: "#EFF6FF" }} />
              <Legend verticalAlign="top" height={26} />
              <Bar dataKey="a" name={`生产线 A（方差 ${fmt(a.variance, 3)}）`} fill={COLOR_A} isAnimationActive={false} radius={[3, 3, 0, 0]} />
              <Bar dataKey="b" name={`生产线 B（方差 ${fmt(b.variance, 3)}）`} fill={COLOR_B} isAnimationActive={false} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
