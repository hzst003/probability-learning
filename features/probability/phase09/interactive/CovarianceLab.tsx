"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { ContributionChart } from "../../phase08/charts/ContributionChart";
import { fmt, fmtSigned, randomSeed } from "../../phase08/utils/stats";
import { PairScatter } from "../charts/PairScatter";
import { CellInput } from "../components/CellInput";
import { type SalesPattern, generateSalesData, pairStats } from "../utils/moments";

export const SALES_DRINK = [10, 12, 14, 16, 18, 20, 22, 24];
export const SALES_SNACK = [12, 14, 16, 18, 20, 22, 24, 26];
const MAX_DAYS = 20;
const MAX_SALES = 500;

/** 第 48 课：两种商品销量关系实验室 */
export function CovarianceLab() {
  const [xs, setXs] = useState<number[]>(SALES_DRINK);
  const [ys, setYs] = useState<number[]>(SALES_SNACK);
  const [selected, setSelected] = useState<number | null>(null);

  const stats = useMemo(() => pairStats(xs, ys), [xs, ys]);
  const n = stats.n;
  const cov = stats.covPopulation;

  function setCell(which: "x" | "y", index: number, value: number) {
    (which === "x" ? setXs : setYs)((prev) => prev.map((v, i) => (i === index ? value : v)));
  }

  function addDay() {
    if (xs.length >= MAX_DAYS) {
      return;
    }
    setXs((prev) => [...prev, Math.round(stats.meanX)]);
    setYs((prev) => [...prev, Math.round(stats.meanY)]);
    setSelected(xs.length);
  }

  function removeDay(index: number) {
    if (xs.length <= 1) {
      return;
    }
    setXs((prev) => prev.filter((_, i) => i !== index));
    setYs((prev) => prev.filter((_, i) => i !== index));
    setSelected(null);
  }

  function generate(pattern: SalesPattern) {
    const count = xs.length >= 3 ? xs.length : 8;
    const data = generateSalesData(pattern, count, randomSeed());
    setXs(data.xs);
    setYs(data.ys);
    setSelected(null);
  }

  function loadNonlinear() {
    // Y = 20 + (X − 10)²：Y 完全由 X 决定，但协方差恰好为 0
    const x = [6, 8, 10, 12, 14];
    setXs(x);
    setYs(x.map((v) => 20 + (v - 10) ** 2));
    setSelected(null);
  }

  function reset() {
    setXs(SALES_DRINK);
    setYs(SALES_SNACK);
    setSelected(null);
  }

  let verdict: { tone: "green" | "red" | "blue" | "orange"; text: string };
  if (n < 2) {
    verdict = { tone: "orange", text: "只有 1 天数据：协方差需要观察“一起变化”，至少需要 2 天数据；样本协方差（÷(n−1)）此时无法计算。" };
  } else if (cov !== null && Math.abs(cov) < 1e-9) {
    verdict = { tone: "blue", text: "协方差等于 0：这些数据里没有线性的共同变化。但注意：协方差为 0 不一定意味着两个变量独立（可以点击“Cov=0 的非线性例子”看看）。" };
  } else if (cov !== null && cov > 0) {
    verdict = { tone: "green", text: "协方差大于 0：饮料销量与零食销量倾向于同方向变化——饮料卖得多的日子，零食也倾向于卖得多。这只是共同变化，并不能说明谁导致谁。" };
  } else {
    verdict = { tone: "red", text: "协方差小于 0：两种商品的销量倾向于反方向变化——一种卖得多的日子，另一种倾向于卖得少。" };
  }

  const productBars = stats.products.map((value, i) => ({ label: `第${i + 1}天`, value }));

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        <ActionButton variant="primary" onClick={() => generate("positive")}>
          <Sparkles className="h-4 w-4" />
          生成正向变化数据
        </ActionButton>
        <ActionButton onClick={() => generate("negative")}>
          <Sparkles className="h-4 w-4" />
          生成反向变化数据
        </ActionButton>
        <ActionButton onClick={() => generate("none")}>
          <Sparkles className="h-4 w-4" />
          生成无明显线性关系的数据
        </ActionButton>
        <ActionButton onClick={loadNonlinear}>Cov=0 的非线性例子</ActionButton>
        <ActionButton onClick={addDay} disabled={xs.length >= MAX_DAYS}>
          <Plus className="h-4 w-4" />
          增加一天（最多 {MAX_DAYS} 天）
        </ActionButton>
        <ActionButton onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          恢复第 48 课示例数据
        </ActionButton>
      </div>
      <p className="text-xs leading-5 text-[#64748B]">
        单元格里可以直接修改销量（0~{MAX_SALES}）。点击表格的一行，或者点击散点图里的点，都会同时高亮对应的数据。生成的数据由程序按目标相关程度生成后取整，协方差永远由表格里的真实数据重新计算。
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <StatCard label="观察天数 n" tone="slate" value={`${n} 天`} />
        <StatCard label="饮料平均 x̄" tone="blue" value={`${fmt(stats.meanX, 2)} 瓶`} hint="每天平均销量" />
        <StatCard label="零食平均 ȳ" tone="blue" value={`${fmt(stats.meanY, 2)} 包`} hint="每天平均销量" />
        <StatCard label="偏差乘积之和" tone="slate" value={fmt(stats.sumProducts, 2)} hint="Σ(xᵢ−x̄)(yᵢ−ȳ)" />
        <StatCard
          label="总体协方差（÷N）"
          tone={cov === null ? "slate" : cov > 1e-9 ? "green" : cov < -1e-9 ? "red" : "blue"}
          value={cov === null ? "—" : `${fmt(cov, 3)}`}
          hint={cov === null ? "没有数据" : `${fmt(stats.sumProducts, 2)} ÷ ${n}`}
        />
        <StatCard
          label="样本协方差（÷(n−1)）"
          tone="orange"
          value={stats.covSample === null ? "无法计算" : fmt(stats.covSample, 3)}
          hint={stats.covSample === null ? "至少需要 2 天数据" : `${fmt(stats.sumProducts, 2)} ÷ ${n - 1}`}
        />
      </div>
      <Notice tone={verdict.tone}>{verdict.text}</Notice>
      <p className="text-xs leading-5 text-[#64748B]">
        本课使用总体协方差（分母 N，把这 {n} 天当作全部数据）。如果这几天只是从更长的时间里抽取的样本，通常使用样本协方差（分母 n−1），两者数值不同，不能混用。协方差的单位是“瓶·包”。
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">数据表格（可编辑）：平均值 → 偏差 → 偏差乘积</p>
          <div className="max-h-[520px] overflow-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full min-w-[560px] text-right text-sm tabular-nums">
              <thead className="sticky top-0 bg-[#EFF6FF] text-[#1D4ED8]">
                <tr>
                  <th className="px-2 py-2 text-left">日期</th>
                  <th className="px-2 py-2">饮料 X（瓶）</th>
                  <th className="px-2 py-2">零食 Y（包）</th>
                  <th className="px-2 py-2">X 偏差</th>
                  <th className="px-2 py-2">Y 偏差</th>
                  <th className="px-2 py-2">偏差乘积</th>
                  <th className="px-2 py-2" aria-label="删除" />
                </tr>
              </thead>
              <tbody>
                {xs.map((x, i) => {
                  const product = stats.products[i] ?? 0;
                  const active = selected === i;
                  return (
                    <tr
                      key={i}
                      onClick={() => setSelected(active ? null : i)}
                      className={`cursor-pointer border-t border-[#F1F5F9] transition ${active ? "bg-[#DBEAFE] ring-2 ring-inset ring-[#2563EB]" : i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}`}
                      aria-selected={active}
                    >
                      <td className="px-2 py-1 text-left">第 {i + 1} 天</td>
                      <td className="px-2 py-1">
                        <CellInput value={x} min={0} max={MAX_SALES} ariaLabel={`第 ${i + 1} 天饮料销量`} onCommit={(v) => setCell("x", i, v)} />
                      </td>
                      <td className="px-2 py-1">
                        <CellInput value={ys[i]} min={0} max={MAX_SALES} ariaLabel={`第 ${i + 1} 天零食销量`} onCommit={(v) => setCell("y", i, v)} />
                      </td>
                      <td className="px-2 py-1">{fmtSigned(stats.devX[i] ?? 0, 2)}</td>
                      <td className="px-2 py-1">{fmtSigned(stats.devY[i] ?? 0, 2)}</td>
                      <td className={`px-2 py-1 font-semibold ${product > 1e-9 ? "bg-[#DCFCE7] text-[#166534]" : product < -1e-9 ? "bg-[#FEE2E2] text-[#991B1B]" : "text-[#64748B]"}`}>
                        {fmtSigned(product, 2)}
                      </td>
                      <td className="px-2 py-1">
                        <button
                          type="button"
                          aria-label={`删除第 ${i + 1} 天`}
                          disabled={xs.length <= 1}
                          onClick={(event) => {
                            event.stopPropagation();
                            removeDay(i);
                          }}
                          className="rounded-md p-1 text-[#64748B] transition hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-[#BFDBFE] bg-[#EFF6FF] font-semibold text-[#1E3A8A]">
                  <td className="px-2 py-2 text-left">平均 / 合计</td>
                  <td className="px-2 py-2">x̄={fmt(stats.meanX, 2)}</td>
                  <td className="px-2 py-2">ȳ={fmt(stats.meanY, 2)}</td>
                  <td className="px-2 py-2">{fmtSigned(stats.devX.reduce((s, v) => s + v, 0), 2)}</td>
                  <td className="px-2 py-2">{fmtSigned(stats.devY.reduce((s, v) => s + v, 0), 2)}</td>
                  <td className="px-2 py-2">Σ={fmtSigned(stats.sumProducts, 2)}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-5 text-[#64748B]">
            偏差之和永远等于 0（偏差有正有负，恰好抵消）。绿色乘积：两个偏差同号（同时高于或同时低于平均）；红色乘积：两个偏差异号（一个高、一个低）。协方差 = 乘积之和 ÷ N。
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">① 饮料与零食销量散点图（虚线是平均值，背景分成四个象限）</p>
          <PairScatter
            xs={xs}
            ys={ys}
            xLabel="饮料销量 X（瓶）"
            yLabel="零食销量 Y（包）"
            digits={0}
            showMeans
            showQuadrants
            colorByProduct
            showIndex
            selected={selected}
            onSelect={(i) => setSelected((prev) => (prev === i ? null : i))}
            height={400}
            badge={cov === null ? undefined : `Cov = ${fmt(cov, 2)}`}
            ariaLabel="饮料与零食销量散点图，含平均值参考线与四象限着色"
          />
          <p className="text-xs leading-5 text-[#64748B]">
            点的编号就是第几天；点击点会高亮左侧表格中对应的行。点的颜色 = 偏差乘积的正负：绿色在“两者同高或同低”的象限，红色在“一高一低”的象限。
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">② 每天的偏差乘积（绿正红负；虚线是它们的平均值，也就是协方差）</p>
        <ContributionChart
          data={productBars}
          total={cov ?? 0}
          totalLabel="协方差"
          unit="瓶·包"
          yTitle="偏差乘积（瓶·包）"
          digits={2}
          height={280}
          valueName="偏差乘积"
          ariaLabel="每天偏差乘积的正负柱状图"
        />
      </div>
    </div>
  );
}
