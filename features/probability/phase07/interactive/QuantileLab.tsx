"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { RefreshCw } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { NormalChart } from "../charts/NormalChart";
import { NumberField } from "../components/NumberField";
import {
  clamp,
  createSeededRng,
  fnum,
  fpct,
  normalCdf,
  normalPdf,
  normalQuantile,
  standardNormals,
  standardQuantile,
  toRaw,
  zScore,
} from "../utils/normal";

const PRESETS = [50, 75, 90, 95, 97.5, 99] as const;
const SAMPLE = 10000;

function tex(value: number, digits = 4): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** 第 39 课：产品质量百分位实验室——由百分位求分位数，再由重量反求百分位 */
export function QuantileLab() {
  const [mu, setMu] = useState(500);
  const [sigma, setSigma] = useState(2);
  const [percent, setPercent] = useState(95);
  const [weight, setWeight] = useState(503);
  const [seed, setSeed] = useState(2026);

  const p = percent / 100;
  const z = standardQuantile(p);
  const xp = normalQuantile(p, mu, sigma);
  const valid = z !== null && xp !== null;
  const f = (x: number) => normalPdf(x, mu, sigma);
  const peak = f(mu);
  const lo = mu - 4.2 * sigma;
  const hi = mu + 4.2 * sigma;

  const zw = zScore(weight, mu, sigma);
  const pw = normalCdf(weight, mu, sigma);

  const zs = useMemo(() => standardNormals(SAMPLE, createSeededRng(seed)), [seed]);
  const xs = useMemo(() => toRaw(zs, mu, sigma), [zs, mu, sigma]);
  const above = valid ? xs.filter((x) => x > xp).length : 0;

  const quartiles = [
    { name: "Q1（25% 分位数）", p: 0.25 },
    { name: "中位数（50%）", p: 0.5 },
    { name: "Q3（75% 分位数）", p: 0.75 },
    { name: "90% 分位数", p: 0.9 },
    { name: "95% 分位数", p: 0.95 },
    { name: "99% 分位数", p: 0.99 },
  ].map((row) => ({ ...row, z: standardQuantile(row.p) ?? 0, x: normalQuantile(row.p, mu, sigma) ?? mu }));

  const isPreset = (value: number) => Math.abs(percent - value) < 1e-9;

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <SliderField label="平均值 μ" value={mu} min={490} max={510} step={0.5} format={(v) => `${v.toFixed(1)} 克`} onChange={setMu} />
          <SliderField label="标准差 σ（必须大于 0）" value={sigma} min={0.5} max={6} step={0.1} format={(v) => `${v.toFixed(1)} 克`} onChange={setSigma} />
        </div>
        <div className="space-y-2">
          <p className="text-sm text-[#475569]">百分位 p（累计概率 F(x)=p）</p>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="常用百分位">
            {PRESETS.map((value) => (
              <Chip key={value} active={isPreset(value)} onClick={() => setPercent(value)}>
                {value}%
              </Chip>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <SliderField label="拖动选择百分位" value={clamp(percent, 0.1, 99.9)} min={0.1} max={99.9} step={0.1} format={(v) => `${v.toFixed(1)}%`} onChange={setPercent} />
            <NumberField
              label="自定义百分位（0 到 100 之间，不含 0 和 100）"
              value={percent}
              min={0}
              max={100}
              minExclusive
              maxExclusive
              unit="%"
              rangeMessage="百分位必须大于 0 且小于 100：0% 和 100% 对应 −∞ 与 +∞，没有有限的分位数"
              onCommit={setPercent}
            />
          </div>
        </div>
      </div>

      {valid ? (
        <>
          <NormalChart
            xMin={lo}
            xMax={hi}
            yMax={peak * 1.25}
            curves={[{ fn: f, color: "#1D4ED8" }]}
            shades={[
              { lo, hi: xp, color: "#3B82F6", opacity: 0.45, label: `左侧累计面积 F(x_p) = ${fpct(p, 2)}` },
              { lo: xp, hi, color: "#F59E0B", opacity: 0.5, label: `右侧剩余面积 = ${fpct(1 - p, 2)}` },
            ]}
            markers={[
              { x: mu, label: "μ", color: "#475569", align: "middle" },
              { x: xp, label: `x_p=${fnum(xp, 3)}`, color: "#DC2626", dashed: false, row: 1, align: xp > mu ? "start" : "end" },
              ...(weight >= lo && weight <= hi ? [{ x: weight, label: `${fnum(weight, 2)} 克`, color: "#7C3AED", row: 3, align: "start" as const }] : []),
            ]}
            dots={[{ x: xp, y: f(xp), color: "#DC2626" }]}
            xLabel="产品重量 x（克）"
            yLabel="概率密度 f(x)"
            ariaLabel={`正态分布 ${fnum(p * 100, 1)}% 分位数 ${fnum(xp, 3)} 克及左右两侧面积`}
            readout={(x) => `x = ${fnum(x, 2)} 克，Z = ${fnum(zScore(x, mu, sigma), 2)}，累计概率 F(x) = ${fpct(normalCdf(x, mu, sigma), 2)}`}
          />

          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <StatCard label="百分位 p" value={`${fnum(percent, 2)}%`} tone="blue" />
            <StatCard label="标准分位数 z_p" value={fnum(z, 4)} tone="blue" hint="Φ(z_p) = p" />
            <StatCard label="产品重量分位数 x_p" value={`${fnum(xp, 3)} 克`} tone="red" hint="x_p = μ + σ·z_p" />
            <StatCard label="左侧累计面积" value={fpct(p, 2)} tone="slate" hint="重量不超过 x_p" />
            <StatCard label="右侧剩余面积" value={fpct(1 - p, 2)} tone="orange" hint="重量高于 x_p" />
          </div>

          <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-white p-4">
            <h4 className="text-sm font-semibold text-[#1D4ED8]">计算过程</h4>
            <div className="overflow-x-auto">
              <BlockMath math={`F(x_p)=${tex(p, 5)}\\ \\Longrightarrow\\ z_p=\\Phi^{-1}(${tex(p, 5)})=${tex(z, 4)}`} />
              <BlockMath math={`x_p=\\mu+\\sigma z_p=${tex(mu, 3)}+${tex(sigma, 3)}\\times${tex(z, 4)}=${tex(xp, 4)}\\ \\text{克}`} />
            </div>
            <p className="text-sm leading-7 text-[#334155]">
              <RichText
                text={`含义：约 ${fnum(p * 100, 2)}% 的产品重量不超过 ${fnum(xp, 3)} 克；剩下约 ${fnum((1 - p) * 100, 2)}% 的产品高于 ${fnum(xp, 3)} 克。注意：${fnum(percent, 2)}% 分位数是一个位置值（单位：克），不是“${fnum(percent, 2)}% 的产品都在它右边”。`}
              />
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#0F172A]">用 {SAMPLE.toLocaleString("en-US")} 件模拟产品验证</h4>
              <ActionButton onClick={() => setSeed(Math.floor(Math.random() * 4294967295))}>
                <RefreshCw className="h-4 w-4" />
                重新抽样
              </ActionButton>
            </div>
            <p className="text-sm leading-7 text-[#475569]">
              {SAMPLE.toLocaleString("en-US")} 件产品中，重量高于 {fnum(xp, 3)} 克的有 <span className="text-lg font-bold text-[#B45309]">{above}</span> 件，
              占 {fpct(above / SAMPLE, 2)}；理论值是 {fpct(1 - p, 2)}（约 {fnum((1 - p) * SAMPLE, 0)} 件）。
              {percent === 95 ? "这 500 件左右就是“最高质量的 5%”。" : ""}
            </p>
          </div>
        </>
      ) : (
        <Notice tone="red">百分位必须大于 0 且小于 100，请重新输入。</Notice>
      )}

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <h4 className="text-sm font-semibold text-[#0F172A]">反向计算：输入产品重量，计算它处于第几百分位</h4>
        <div className="grid gap-4 md:grid-cols-2">
          <NumberField label="产品重量（克）" value={weight} min={-1e6} max={1e6} unit="克" onCommit={setWeight} rangeMessage="请输入 −1000000 到 1000000 之间的数" />
          <SliderField label="拖动产品重量" value={clamp(weight, mu - 4 * sigma, mu + 4 * sigma)} min={mu - 4 * sigma} max={mu + 4 * sigma} step={0.05} format={(v) => `${v.toFixed(2)} 克`} onChange={setWeight} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="标准分数 Z" value={fnum(zw, 4)} tone="blue" hint={`(${fnum(weight, 2)}−${fnum(mu, 1)})/${fnum(sigma, 2)}`} />
          <StatCard label="累计概率 Φ(Z)" value={fnum(pw, 5)} tone="blue" />
          <StatCard label="所处百分位" value={`第 ${fnum(pw * 100, 2)} 百分位`} tone="green" />
          <StatCard label="比它重的产品占比" value={fpct(1 - pw, 2)} tone="orange" />
        </div>
        <p className="text-sm leading-7 text-[#475569]">
          {fnum(weight, 2)} 克的产品不比约 {fnum(pw * 100, 2)}% 的产品重（即这些产品的重量都不超过它），约有 {fnum((1 - pw) * 100, 2)}% 的产品比它更重。
          {pw >= 0.95 ? " 它已经进入最高 5% 的行列。" : ""}
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[480px] text-left text-sm">
          <caption className="px-3 pt-3 text-left text-sm font-semibold text-[#0F172A]">常用分位数一览（随上方 μ、σ 实时更新）</caption>
          <thead>
            <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
              <th className="px-3 py-2 font-medium">名称</th>
              <th className="px-3 py-2 text-right font-medium">累计概率 p</th>
              <th className="px-3 py-2 text-right font-medium">z_p</th>
              <th className="px-3 py-2 text-right font-medium">重量 x_p（克）</th>
            </tr>
          </thead>
          <tbody>
            {quartiles.map((row) => (
              <tr key={row.name} className="border-b border-[#F1F5F9] last:border-0">
                <td className="px-3 py-2 font-medium text-[#0F172A]">{row.name}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fnum(row.p, 2)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fnum(row.z, 4)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#1D4ED8]">{fnum(row.x, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
