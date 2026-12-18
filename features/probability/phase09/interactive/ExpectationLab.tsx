"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RotateCcw, Shuffle } from "lucide-react";
import { NumberField } from "../../phase07/components/NumberField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { fmt, fmtSigned, mean, niceAxis, randomSeed, clamp } from "../../phase08/utils/stats";
import { type Dependence, type ShopParams, shopTheory, simulateShop } from "../utils/moments";

const DEFAULTS: ShopParams = { meanA: 20, spreadA: 10, qtyA: 50, meanB: 30, spreadB: 15, qtyB: 30, fixedCost: 500 };
const DAY_OPTIONS = [30, 100, 300] as const;
const COLOR_A = "#2563EB";
const COLOR_B = "#0EA5E9";
const COLOR_Z = "#0F172A";

const DEPENDENCE: { id: Dependence; label: string; note: string }[] = [
  { id: "independent", label: "A、B 相互独立", note: "A 的收益与 B 的收益互不影响。" },
  { id: "same", label: "同涨同跌（正相关）", note: "A 当天收益高时 B 也倾向于高：两者不独立。" },
  { id: "opposite", label: "此消彼长（负相关）", note: "A 当天收益高时 B 倾向于低：两者不独立。" },
];

/** 第 46 课：商店销售收益计算器 */
export function ExpectationLab() {
  const [p, setP] = useState<ShopParams>(DEFAULTS);
  const [days, setDays] = useState<number>(100);
  const [dependence, setDependence] = useState<Dependence>("same");
  const [seed, setSeed] = useState(2026);
  const [coef, setCoef] = useState({ a: 2, b: 3, c: 100 });

  function update(key: keyof ShopParams, value: number, integer = false) {
    setP((prev) => ({ ...prev, [key]: integer ? Math.round(value) : value }));
  }

  const theory = useMemo(() => shopTheory(p), [p]);
  const rows = useMemo(() => simulateShop(p, days, dependence, seed), [p, days, dependence, seed]);

  const sampleX = mean(rows.map((r) => r.x));
  const sampleY = mean(rows.map((r) => r.y));
  const sampleZ = mean(rows.map((r) => r.z));
  const sampleLinear = mean(rows.map((r) => coef.a * r.x + coef.b * r.y + coef.c));
  const theoryLinear = coef.a * theory.expectA + coef.b * theory.expectB + coef.c;

  const compareData = [
    { name: "商品 A：E(X)", theory: theory.expectA, sample: sampleX },
    { name: "商品 B：E(Y)", theory: theory.expectB, sample: sampleY },
    { name: "总收益：E(X+Y)", theory: theory.expectTotal, sample: sampleZ },
  ];
  const compareAxis = niceAxis(0, Math.max(1, ...compareData.flatMap((d) => [d.theory, d.sample])) * 1.1, 5);

  const zValues = rows.map((r) => r.z);
  const lineLo = Math.min(...zValues, theory.expectTotal);
  const lineHi = Math.max(...zValues, theory.expectTotal);
  const lineAxis = niceAxis(Math.max(0, lineLo - (lineHi - lineLo) * 0.1), lineHi + (lineHi - lineLo) * 0.1 + 1, 6);

  const dep = DEPENDENCE.find((d) => d.id === dependence) ?? DEPENDENCE[0];

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: COLOR_A }} />
            商品 A（饮料）参数
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <NumberField label="每件平均收益" value={p.meanA} min={0} max={1000} unit="元/件" onCommit={(v) => update("meanA", v)} rangeMessage="请输入 0~1000 的数" />
            <NumberField label="销售数量" value={p.qtyA} min={0} max={200} unit="件/天" inputMode="numeric" onCommit={(v) => update("qtyA", v, true)} rangeMessage="请输入 0~200 的整数" />
            <NumberField label="收益变化范围 ±" value={p.spreadA} min={0} max={500} unit="元/件" onCommit={(v) => update("spreadA", v)} hint="每件收益在“平均±范围”内均匀变化" rangeMessage="请输入 0~500 的数" />
          </div>
        </div>
        <div className="space-y-3 rounded-xl border border-[#BAE6FD] bg-white p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: COLOR_B }} />
            商品 B（零食）参数
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <NumberField label="每件平均收益" value={p.meanB} min={0} max={1000} unit="元/件" onCommit={(v) => update("meanB", v)} rangeMessage="请输入 0~1000 的数" />
            <NumberField label="销售数量" value={p.qtyB} min={0} max={200} unit="件/天" inputMode="numeric" onCommit={(v) => update("qtyB", v, true)} rangeMessage="请输入 0~200 的整数" />
            <NumberField label="收益变化范围 ±" value={p.spreadB} min={0} max={500} unit="元/件" onCommit={(v) => update("spreadB", v)} hint="每件收益在“平均±范围”内均匀变化" rangeMessage="请输入 0~500 的数" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <NumberField label="每天固定运营成本" value={p.fixedCost} min={0} max={100000} unit="元/天" onCommit={(v) => update("fixedCost", v)} rangeMessage="请输入 0~100000 的数" />
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">模拟设置：A、B 之间的关系（期望的结果都不会变）</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="A、B 的依赖关系">
            {DEPENDENCE.map((d) => (
              <Chip key={d.id} active={dependence === d.id} onClick={() => setDependence(d.id)}>
                {d.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-[#475569]">模拟天数：</span>
            {DAY_OPTIONS.map((d) => (
              <Chip key={d} active={days === d} onClick={() => setDays(d)}>
                {d} 天
              </Chip>
            ))}
            <ActionButton onClick={() => setSeed(randomSeed())}>
              <Shuffle className="h-4 w-4" />
              重新模拟
            </ActionButton>
            <ActionButton
              onClick={() => {
                setP(DEFAULTS);
                setDays(100);
                setDependence("same");
                setSeed(2026);
                setCoef({ a: 2, b: 3, c: 100 });
              }}
            >
              <RotateCcw className="h-4 w-4" />
              恢复默认
            </ActionButton>
          </div>
          <p className="text-xs leading-5 text-[#64748B]">{dep.note}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="商品 A 期望收益 E(X)" tone="blue" value={`${fmt(theory.expectA, 2)} 元`} hint={`${p.qtyA} 件 × ${fmt(p.meanA, 2)} 元/件`} />
        <StatCard label="商品 B 期望收益 E(Y)" tone="blue" value={`${fmt(theory.expectB, 2)} 元`} hint={`${p.qtyB} 件 × ${fmt(p.meanB, 2)} 元/件`} />
        <StatCard label="总收益期望 E(X+Y)" tone="green" value={`${fmt(theory.expectTotal, 2)} 元`} hint="= E(X) + E(Y)" />
        <StatCard label="固定运营成本 C" tone="orange" value={`${fmt(p.fixedCost, 2)} 元`} hint="每天固定支出" />
        <StatCard
          label="净收益期望 E(X+Y)−C"
          tone={theory.expectNet >= 0 ? "green" : "red"}
          value={`${fmt(theory.expectNet, 2)} 元`}
          hint={theory.expectNet >= 0 ? "平均每天盈利" : "平均每天亏损"}
        />
      </div>

      <Notice tone="blue">
        在当前“{dep.label}”的 {days} 天模拟中：样本平均 X̄={fmt(sampleX, 1)} 元，Ȳ={fmt(sampleY, 1)} 元，Z̄={fmt(sampleZ, 1)} 元。样本平均 Z̄ 恰好等于 X̄+Ȳ={fmt(sampleX + sampleY, 1)} 元，并且在天数较多时接近理论值 {fmt(theory.expectTotal, 1)} 元（差 {fmtSigned(sampleZ - theory.expectTotal, 1)} 元）。切换成任何一种依赖方式，理论期望都不变。
      </Notice>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">① 两种商品收益对比（理论期望 vs 样本平均）</p>
          <div role="img" aria-label="两种商品与总收益的理论期望和样本平均对比图" className="w-full">
            <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
              <BarChart data={compareData} margin={{ top: 14, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} interval={0} />
                <YAxis
                  domain={compareAxis.domain}
                  ticks={compareAxis.ticks}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  width={56}
                  tickFormatter={(v: number) => fmt(v, 0)}
                  label={{ value: "每天收益（元）", angle: -90, position: "insideLeft", offset: 6, fontSize: 12, fill: "#64748B" }}
                />
                <Tooltip formatter={(value, name) => [`${fmt(Number(value), 2)} 元`, String(name)]} cursor={{ fill: "#EFF6FF" }} />
                <Legend verticalAlign="top" height={26} />
                <Bar dataKey="theory" name="理论期望" fill="#16A34A" isAnimationActive={false} radius={[3, 3, 0, 0]} />
                <Bar dataKey="sample" name={`样本平均（${days} 天）`} fill={COLOR_A} isAnimationActive={false} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">② 每天总收益变化图（含理论期望参考线）</p>
          <div role="img" aria-label="每天总收益变化折线图与理论期望参考线" className="w-full">
            <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
              <LineChart data={rows} margin={{ top: 22, right: 16, bottom: 24, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="day"
                  type="number"
                  domain={[1, Math.max(2, days)]}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  allowDecimals={false}
                  label={{ value: "第几天", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
                />
                <YAxis
                  domain={lineAxis.domain}
                  ticks={lineAxis.ticks}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  width={56}
                  tickFormatter={(v: number) => fmt(v, 0)}
                  label={{ value: "总收益 Z（元）", angle: -90, position: "insideLeft", offset: 6, fontSize: 12, fill: "#64748B" }}
                />
                <Tooltip formatter={(value) => [`${fmt(Number(value), 2)} 元`, "当天总收益"]} labelFormatter={(label) => `第 ${label} 天`} />
                <ReferenceLine y={theory.expectTotal} stroke="#16A34A" strokeWidth={2} ifOverflow="extendDomain" label={{ value: `理论期望 ${fmt(theory.expectTotal, 0)}`, position: "insideTopRight", fontSize: 11, fill: "#166534" }} />
                <ReferenceLine y={sampleZ} stroke="#F97316" strokeDasharray="6 4" strokeWidth={1.8} ifOverflow="extendDomain" label={{ value: `样本平均 ${fmt(sampleZ, 0)}`, position: "insideBottomRight", fontSize: 11, fill: "#9A3412" }} />
                <Line dataKey="z" name="当天总收益" type="monotone" stroke={COLOR_Z} strokeWidth={1.6} dot={days <= 30 ? { r: 2.5 } : false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#64748B]">折线是每天的总收益 Z，每天会上下波动；绿色线是理论期望，橙色虚线是这些天的样本平均。</p>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-4">
        <p className="text-sm font-semibold text-[#0F172A]">额外实验：自己计算 E(aX+bY+c)（默认就是本课的 E(2X+3Y+100)）</p>
        <p className="text-xs leading-5 text-[#64748B]">这里的 X、Y 是“商品 A、B 一天的总收益”，期望来自上面的参数：E(X)={fmt(theory.expectA, 2)} 元，E(Y)={fmt(theory.expectB, 2)} 元。</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberField label="倍数 a" value={coef.a} min={-20} max={20} onCommit={(v) => setCoef((prev) => ({ ...prev, a: v }))} rangeMessage="请输入 −20~20 的数" />
          <NumberField label="倍数 b" value={coef.b} min={-20} max={20} onCommit={(v) => setCoef((prev) => ({ ...prev, b: v }))} rangeMessage="请输入 −20~20 的数" />
          <NumberField label="固定金额 c（元）" value={coef.c} min={-100000} max={100000} onCommit={(v) => setCoef((prev) => ({ ...prev, c: clamp(v, -100000, 100000) }))} rangeMessage="请输入 −100000~100000 的数" />
        </div>
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[480px] text-left text-sm tabular-nums">
            <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
              <tr>
                <th className="px-3 py-2">项</th>
                <th className="px-3 py-2">来源（代入数值）</th>
                <th className="px-3 py-2">数值（元）</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white">
                <td className="px-3 py-1.5">a·E(X)</td>
                <td className="px-3 py-1.5">
                  {fmt(coef.a, 2)} × {fmt(theory.expectA, 2)}
                </td>
                <td className="px-3 py-1.5">{fmt(coef.a * theory.expectA, 2)}</td>
              </tr>
              <tr className="bg-[#F8FAFC]">
                <td className="px-3 py-1.5">b·E(Y)</td>
                <td className="px-3 py-1.5">
                  {fmt(coef.b, 2)} × {fmt(theory.expectB, 2)}
                </td>
                <td className="px-3 py-1.5">{fmt(coef.b * theory.expectB, 2)}</td>
              </tr>
              <tr className="bg-white">
                <td className="px-3 py-1.5">c</td>
                <td className="px-3 py-1.5">固定金额，直接加上</td>
                <td className="px-3 py-1.5">{fmt(coef.c, 2)}</td>
              </tr>
              <tr className="bg-[#EFF6FF] font-semibold text-[#1E3A8A]">
                <td className="px-3 py-2">E(aX+bY+c)</td>
                <td className="px-3 py-2">三项相加（理论值）</td>
                <td className="px-3 py-2">{fmt(theoryLinear, 2)}</td>
              </tr>
              <tr className="bg-white">
                <td className="px-3 py-1.5">模拟检验</td>
                <td className="px-3 py-1.5">{days} 天里 aX+bY+c 的样本平均</td>
                <td className="px-3 py-1.5">{fmt(sampleLinear, 2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Notice tone="green">
          无论上面选择“独立”“同涨同跌”还是“此消彼长”，理论值 {fmt(theoryLinear, 2)} 元都不会改变，样本平均也都围绕它波动。这就是：期望的线性性质不要求变量独立。
        </Notice>
      </div>
    </div>
  );
}
