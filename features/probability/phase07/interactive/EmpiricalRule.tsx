"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice } from "../../phase05/interactive/ui";
import { NormalChart, type ChartShade } from "../charts/NormalChart";
import { centralMass, createSeededRng, fnum, fpct, normalPdf, standardNormals, toRaw } from "../utils/normal";

const SAMPLE = 10000;

const BANDS = [
  { k: 3, color: "#FB923C", name: "μ±3σ" },
  { k: 2, color: "#34D399", name: "μ±2σ" },
  { k: 1, color: "#60A5FA", name: "μ±1σ" },
] as const;

/** 第 36 课：68—95—99.7 规则——三个区间用不同颜色填充，并与 10000 件随机产品对照 */
export function EmpiricalRule() {
  const [mu, setMu] = useState(500);
  const [sigma, setSigma] = useState(2);
  const [shown, setShown] = useState<Record<number, boolean>>({ 1: true, 2: true, 3: true });
  const [seed, setSeed] = useState(7);

  const zs = useMemo(() => standardNormals(SAMPLE, createSeededRng(seed)), [seed]);
  const xs = useMemo(() => toRaw(zs, mu, sigma), [zs, mu, sigma]);
  const fn = (x: number) => normalPdf(x, mu, sigma);

  const shades: ChartShade[] = BANDS.filter((b) => shown[b.k]).map((b) => ({
    lo: mu - b.k * sigma,
    hi: mu + b.k * sigma,
    color: b.color,
    opacity: 0.55,
    label: `${b.name}：${fpct(centralMass(b.k), 2)}`,
  }));

  const rows = [1, 2, 3].map((k) => {
    const lo = mu - k * sigma;
    const hi = mu + k * sigma;
    const inside = xs.filter((x) => x >= lo && x <= hi).length;
    return { k, lo, hi, theory: centralMass(k), inside, outside: SAMPLE - inside };
  });

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <SliderField label="平均重量 μ" value={mu} min={490} max={510} step={0.5} format={(v) => `${v.toFixed(1)} 克`} onChange={setMu} />
          <SliderField label="标准差 σ" value={sigma} min={0.8} max={5} step={0.1} format={(v) => `${v.toFixed(1)} 克`} onChange={setSigma} />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="显示哪些区间">
          <span className="text-sm text-[#475569]">显示区间：</span>
          {[1, 2, 3].map((k) => (
            <Chip key={k} active={shown[k]} onClick={() => setShown((prev) => ({ ...prev, [k]: !prev[k] }))}>
              μ±{k}σ
            </Chip>
          ))}
          <ActionButton onClick={() => setSeed(Math.floor(Math.random() * 4294967295))}>
            <RefreshCw className="h-4 w-4" />
            重新抽取 {SAMPLE.toLocaleString("en-US")} 件产品
          </ActionButton>
        </div>
      </div>

      <NormalChart
        xMin={mu - 4.2 * sigma}
        xMax={mu + 4.2 * sigma}
        yMax={normalPdf(mu, mu, sigma) * 1.2}
        curves={[{ fn, color: "#1D4ED8" }]}
        shades={shades}
        markers={[
          { x: mu, label: "μ", color: "#1D4ED8", dashed: false, align: "middle" },
          ...[1, 2, 3].flatMap((k) => [
            { x: mu - k * sigma, label: `−${k}σ`, color: "#475569", row: k, align: "end" as const },
            { x: mu + k * sigma, label: `+${k}σ`, color: "#475569", row: k },
          ]),
        ]}
        xLabel="产品重量 x（克）"
        yLabel="概率密度 f(x)"
        ariaLabel="正态曲线上 μ±1σ、μ±2σ、μ±3σ 三个区间的填充"
        readout={(x) => `x = ${fnum(x, 2)} 克，距平均值 ${fnum(Math.abs(x - mu) / sigma, 2)} 个标准差`}
      />

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#64748B]">
              <th className="px-3 py-2 font-medium">区间</th>
              <th className="px-3 py-2 font-medium">重量范围（克）</th>
              <th className="px-3 py-2 text-right font-medium">理论比例</th>
              <th className="px-3 py-2 text-right font-medium">1000 件中约有</th>
              <th className="px-3 py-2 text-right font-medium">本次 {SAMPLE.toLocaleString("en-US")} 件实测比例</th>
              <th className="px-3 py-2 text-right font-medium">区间外件数</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.k} className="border-b border-[#F1F5F9] last:border-0">
                <td className="px-3 py-2 font-semibold text-[#0F172A]">μ±{row.k}σ</td>
                <td className="px-3 py-2 tabular-nums text-[#334155]">
                  {fnum(row.lo, 2)} ~ {fnum(row.hi, 2)}
                </td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#1D4ED8]">{fpct(row.theory, 2)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-[#334155]">{Math.round(row.theory * 1000)} 件</td>
                <td className="px-3 py-2 text-right tabular-nums text-[#166534]">{fpct(row.inside / SAMPLE, 2)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-[#991B1B]">{row.outside}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Notice tone="orange">
        <RichText text="注意：68—95—99.7 是正态分布下的近似经验规则，不是所有数据都适用。偏斜的数据（如等待时间）、有明显两个峰的数据，落在 $\mu\pm\sigma$ 内的比例可能和 68% 相差很远。" />
      </Notice>
    </div>
  );
}
