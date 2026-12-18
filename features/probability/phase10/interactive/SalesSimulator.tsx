"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { fmt, randomSeed } from "../../phase08/utils/stats";
import { ProfitRelationChart, SalesComboChart, SalesScatter, type SalesPoint } from "../charts/SalesCharts";
import { PROFIT_A, PROFIT_B, type SalesRecord, WEEK_RECORDS, generateSalesDay, salesProfit, summarizeSales } from "../utils/joint";

const WEEK_NAMES = ["周一", "周二", "周三", "周四", "周五"];

function dayName(count: number): string {
  return count < WEEK_NAMES.length ? WEEK_NAMES[count] : `第 ${count + 1} 天`;
}

function show(value: number | null, digits = 2): string {
  return value === null ? "—" : fmt(value, digits);
}

/** 第 51 课：双商品销售模拟器 */
export function SalesSimulator() {
  const [records, setRecords] = useState<SalesRecord[]>(WEEK_RECORDS);
  const [x, setX] = useState(10);
  const [y, setY] = useState(20);
  const [profitA, setProfitA] = useState(PROFIT_A);
  const [profitB, setProfitB] = useState(PROFIT_B);
  const [selected, setSelected] = useState<number | null>(null);

  const summary = useMemo(() => summarizeSales(records, profitA, profitB), [records, profitA, profitB]);
  const points: SalesPoint[] = useMemo(
    () => records.map((r, i) => ({ ...r, profit: summary.profits[i] })),
    [records, summary],
  );
  const z = salesProfit(x, y, profitA, profitB);
  const chosen = selected !== null ? points[selected] : undefined;

  function addRecord() {
    setRecords((prev) => [...prev, { day: dayName(prev.length), x, y }]);
  }

  function randomDay() {
    const day = generateSalesDay(randomSeed());
    setX(day.x);
    setY(day.y);
  }

  function removeRecord(index: number) {
    setRecords((prev) => prev.filter((_, i) => i !== index).map((r, i) => ({ ...r, day: dayName(i) })));
    setSelected(null);
  }

  function reset() {
    setRecords(WEEK_RECORDS);
    setX(10);
    setY(20);
    setProfitA(PROFIT_A);
    setProfitB(PROFIT_B);
    setSelected(null);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">今天的销量：一对数 (X, Y)</p>
          <SliderField label="商品 A（饮料）销量 X" value={x} min={0} max={40} step={1} format={(v) => `${v} 件`} onChange={setX} />
          <SliderField label="商品 B（零食）销量 Y" value={y} min={0} max={50} step={1} format={(v) => `${v} 件`} onChange={setY} />
        </div>
        <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">每件利润（元）</p>
          <SliderField label="商品 A 每件利润" value={profitA} min={0} max={20} step={1} format={(v) => `${v} 元`} onChange={setProfitA} />
          <SliderField label="商品 B 每件利润" value={profitB} min={0} max={20} step={1} format={(v) => `${v} 元`} onChange={setProfitB} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <ActionButton variant="primary" onClick={addRecord}>
          <Plus className="h-4 w-4" />
          增加销售记录
        </ActionButton>
        <ActionButton onClick={randomDay}>
          <Shuffle className="h-4 w-4" />
          随机生成一天
        </ActionButton>
        <ActionButton onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          恢复一周示例数据
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="商品 A 销量 X" value={`${x} 件`} tone="blue" />
        <StatCard label="商品 B 销量 Y" value={`${y} 件`} tone="blue" />
        <StatCard
          label="总利润 Z = aX + bY"
          value={`${fmt(z, 0)} 元`}
          tone="green"
          hint={`${profitA}×${x} + ${profitB}×${y} = ${profitA * x} + ${profitB * y} = ${fmt(z, 0)}`}
        />
        <StatCard label={`销量平均值 X̄（${summary.count} 天）`} value={`${show(summary.meanX)} 件`} />
        <StatCard label={`销量平均值 Ȳ（${summary.count} 天）`} value={`${show(summary.meanY)} 件`} />
        <StatCard
          label="利润平均值 Z̄"
          value={`${show(summary.meanProfit)} 元`}
          tone="orange"
          hint={summary.meanX !== null && summary.meanY !== null ? `= ${profitA}×${show(summary.meanX)} + ${profitB}×${show(summary.meanY)}` : undefined}
        />
      </div>

      {summary.count === 0 ? <Notice tone="orange">目前没有销售记录。调整滑块后点击“增加销售记录”，或恢复示例数据。</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 1：二维销量散点图（点击数据点查看详情）</h4>
          <SalesScatter points={points} selected={selected} onSelect={setSelected} preview={{ x, y }} ariaLabel="商品 A 销量与商品 B 销量的二维散点图" />
          {chosen ? (
            <div className="rounded-lg border border-[#FED7AA] bg-[#FFF7ED] p-3 text-sm leading-7 text-[#7C2D12]">
              <p className="font-semibold">{chosen.day}</p>
              <p>
                商品 A 销量 X = {chosen.x} 件，商品 B 销量 Y = {chosen.y} 件，(X, Y) = ({chosen.x}, {chosen.y})
              </p>
              <p>
                模拟利润 Z = {profitA}×{chosen.x} + {profitB}×{chosen.y} = {fmt(chosen.profit, 0)} 元
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">橙色菱形是滑块当前设置的 (X, Y)，点击“增加销售记录”就会变成一个新的蓝点。</p>
          )}
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 2：商品销量组合图</h4>
          <SalesComboChart points={points} ariaLabel="每天商品 A 与商品 B 销量的分组柱状图" />
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <h4 className="text-sm font-semibold text-[#0F172A]">图 3：销量与利润关系图（利润由 X、Y 共同决定）</h4>
        <ProfitRelationChart points={points} profitA={profitA} profitB={profitB} ariaLabel="销量与总利润的关系散点图" />
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[460px] text-left text-sm">
          <thead>
            <tr className="bg-[#EFF6FF] text-[#1D4ED8]">
              <th className="px-3 py-2">日期</th>
              <th className="px-3 py-2">X（件）</th>
              <th className="px-3 py-2">Y（件）</th>
              <th className="px-3 py-2">总利润 Z（元）</th>
              <th className="px-3 py-2">操作</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={i} className={selected === i ? "bg-[#FFF7ED]" : i % 2 ? "bg-[#F8FAFC]" : ""}>
                <td className="px-3 py-1.5">
                  <button type="button" className="font-medium text-[#2563EB] hover:underline" onClick={() => setSelected(selected === i ? null : i)}>
                    {p.day}
                  </button>
                </td>
                <td className="px-3 py-1.5 tabular-nums">{p.x}</td>
                <td className="px-3 py-1.5 tabular-nums">{p.y}</td>
                <td className="px-3 py-1.5 tabular-nums">{fmt(p.profit, 0)}</td>
                <td className="px-3 py-1.5">
                  <button type="button" aria-label={`删除${p.day}`} onClick={() => removeRecord(i)} className="inline-flex items-center gap-1 text-xs text-[#B91C1C] hover:underline">
                    <Trash2 className="h-3.5 w-3.5" />
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Notice>
        两个变量 X、Y 合在一起，用一个点 (X, Y) 描述一天的销售情况；它们还能共同决定另一个结果：总利润 Z = {profitA}X + {profitB}Y。改变任何一个滑块，上面的数字和三张图都会同步变化。
      </Notice>
    </div>
  );
}
