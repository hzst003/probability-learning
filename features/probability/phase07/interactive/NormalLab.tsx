"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { HistogramChart } from "../../phase06/charts/HistogramChart";
import { NormalChart } from "../charts/NormalChart";
import {
  countInRange,
  createSeededRng,
  fnum,
  fpct,
  histogram,
  normalPdf,
  standardNormals,
  summarize,
  toRaw,
  centralMass,
} from "../utils/normal";

const DEFAULT_MU = 500;
const DEFAULT_SIGMA = 2;
const SAMPLE_SIZES = [100, 1000, 10000] as const;
const BINS = 26;
/** 横轴固定窗口：让曲线的平移、变宽、变窄都能直接看出来 */
const X_MIN = 484;
const X_MAX = 516;

/** 第 36 课：产品加工误差实验室——拖动 μ、σ，观察钟形曲线；随机抽样并与理论密度比较 */
export function NormalLab() {
  const [mu, setMu] = useState(DEFAULT_MU);
  const [sigma, setSigma] = useState(DEFAULT_SIGMA);
  const [d, setD] = useState(2);
  const [fixedAxis, setFixedAxis] = useState(true);
  const [count, setCount] = useState<number>(1000);
  // 首屏使用固定种子（渲染必须是确定性的）；点击按钮时才换成随机种子
  const [seed, setSeed] = useState(20260516);

  const peak = normalPdf(mu, mu, sigma);
  const yMax = fixedAxis ? 0.55 : peak * 1.25;

  // 标准正态随机数 Z 保持不变，X = μ + σZ：拖动 μ、σ 时，同一批产品随之平移、拉伸
  const zs = useMemo(() => standardNormals(count, createSeededRng(seed)), [count, seed]);
  const xs = useMemo(() => toRaw(zs, mu, sigma), [zs, mu, sigma]);
  const stats = useMemo(() => summarize(xs), [xs]);
  const sampleSd = Math.sqrt(stats.variance);
  const bins = useMemo(() => histogram(xs, mu - 4 * sigma, mu + 4 * sigma, BINS), [xs, mu, sigma]);
  const within1 = countInRange(xs, mu - sigma, mu + sigma) / Math.max(count, 1);

  const left = mu - d;
  const right = mu + d;
  const fLeft = normalPdf(left, mu, sigma);
  const fRight = normalPdf(right, mu, sigma);

  function reset() {
    setMu(DEFAULT_MU);
    setSigma(DEFAULT_SIGMA);
    setD(2);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <SliderField
            label="平均重量 μ"
            value={mu}
            min={490}
            max={510}
            step={0.5}
            format={(v) => `${v.toFixed(1)} 克`}
            onChange={setMu}
            hint="拖动 μ：曲线整体左右平移，形状不变。"
          />
          <SliderField
            label="标准差 σ"
            value={sigma}
            min={0.8}
            max={6}
            step={0.1}
            format={(v) => `${v.toFixed(1)} 克`}
            onChange={setSigma}
            hint="拖动 σ：σ 越大曲线越宽越矮，σ 越小越窄越高。"
          />
          <SliderField
            label="对称实验：到平均值的距离 d"
            value={d}
            min={0}
            max={8}
            step={0.1}
            format={(v) => `${v.toFixed(1)} 克`}
            onChange={setD}
            hint="橙色、紫色两个点关于 μ 对称，高度始终相等。"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#475569]">
            <input type="checkbox" checked={fixedAxis} onChange={(event) => setFixedAxis(event.target.checked)} className="h-4 w-4 accent-[#2563EB]" />
            固定纵轴比例（便于观察高矮变化）
          </label>
          <ActionButton onClick={reset}>恢复默认（μ=500，σ=2）</ActionButton>
        </div>
      </div>

      <NormalChart
        xMin={X_MIN}
        xMax={X_MAX}
        yMax={yMax}
        curves={[
          { fn: (x) => normalPdf(x, DEFAULT_MU, DEFAULT_SIGMA), color: "#94A3B8", dashed: true, width: 1.8, label: "默认曲线 N(500, 2²)（对照）" },
          { fn: (x) => normalPdf(x, mu, sigma), color: "#1D4ED8", label: `当前曲线 N(${fnum(mu, 1)}, ${fnum(sigma, 1)}²)` },
        ]}
        shades={[{ lo: mu - sigma, hi: mu + sigma, color: "#93C5FD", opacity: 0.45, label: "μ±σ 区间", fn: (x) => normalPdf(x, mu, sigma) }]}
        markers={[
          { x: mu, label: `μ=${fnum(mu, 1)}`, color: "#1D4ED8", dashed: false, align: "middle" },
          { x: mu - sigma, label: "μ−σ", color: "#EA580C", row: 1, align: "end" },
          { x: mu + sigma, label: "μ+σ", color: "#EA580C", row: 1 },
        ]}
        dots={[
          { x: left, y: fLeft, color: "#F59E0B", label: "μ−d" },
          { x: right, y: fRight, color: "#7C3AED", label: "μ+d" },
        ]}
        xLabel="产品重量 x（克）"
        yLabel="概率密度 f(x)"
        ariaLabel={`正态分布曲线，平均值 ${mu} 克，标准差 ${sigma} 克`}
        readout={(x) => `x = ${fnum(x, 2)} 克，f(x) = ${fnum(normalPdf(x, mu, sigma), 4)}，距平均值 ${fnum((x - mu) / sigma, 2)} 个标准差`}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="曲线最高点 f(μ)" value={fnum(peak, 4)} tone="blue" hint="= 1/(σ√(2π))" />
        <StatCard label="f(μ−d)" value={fnum(fLeft, 5)} tone="orange" hint={`重量 ${fnum(left, 1)} 克`} />
        <StatCard label="f(μ+d)" value={fnum(fRight, 5)} tone="slate" hint={`重量 ${fnum(right, 1)} 克`} />
        <StatCard label="方差 σ²" value={fnum(sigma * sigma, 2)} tone="slate" hint="单位：克²" />
      </div>
      <Notice tone="blue">
        <RichText
          text={`对称：$f(\\mu-d)=f(\\mu+d)$，现在两者分别是 ${fnum(fLeft, 6)} 和 ${fnum(fRight, 6)}（相差 ${Math.abs(fLeft - fRight).toExponential(1)}）。σ 变大时最高点 $f(\\mu)=\\dfrac{1}{\\sigma\\sqrt{2\\pi}}$ 从 ${fnum(peak, 4)} 变小，曲线变宽，但总面积始终等于 1。`}
        />
      </Notice>

      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-[#0F172A]">随机抽样：生成产品重量，与理论曲线比较</h4>
            <p className="mt-1 text-xs leading-5 text-[#64748B]">
              样本按 N(μ, σ²) 随机生成（Box–Muller 方法）。拖动上面的 μ、σ，同一批产品会随之平移、拉伸。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="样本数量">
            {SAMPLE_SIZES.map((n) => (
              <Chip key={n} active={count === n} onClick={() => setCount(n)}>
                {n.toLocaleString("en-US")} 件
              </Chip>
            ))}
            <ActionButton variant="primary" onClick={() => setSeed(Math.floor(Math.random() * 4294967295))}>
              <RefreshCw className="h-4 w-4" />
              重新抽样
            </ActionButton>
          </div>
        </div>

        <HistogramChart
          bins={bins}
          mode="density"
          theory={(x) => normalPdf(x, mu, sigma)}
          theoryName="理论正态密度曲线"
          xTitle="产品重量（克，组中心）"
          ariaLabel={`${count} 件产品重量直方图与理论正态密度曲线`}
        />

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="理论平均值 μ" value={`${fnum(mu, 3)} 克`} tone="blue" />
          <StatCard label="实际平均值" value={`${fnum(stats.mean, 3)} 克`} tone="green" hint={`与理论相差 ${fnum(Math.abs(stats.mean - mu), 3)}`} />
          <StatCard label="理论标准差 σ" value={`${fnum(sigma, 3)} 克`} tone="blue" />
          <StatCard label="实际标准差" value={`${fnum(sampleSd, 3)} 克`} tone="green" hint={`与理论相差 ${fnum(Math.abs(sampleSd - sigma), 3)}`} />
        </div>
        <p className="text-sm leading-7 text-[#475569]">
          本批 {count.toLocaleString("en-US")} 件产品中，重量落在 μ±σ 内的占 <span className="font-semibold text-[#1D4ED8]">{fpct(within1, 2)}</span>
          （理论值 {fpct(centralMass(1), 2)}）。样本越多，直方图越贴合理论曲线，实际平均值、标准差也越接近 μ、σ——可以依次点击 100、1000、10000 件对比。
        </p>
      </div>
    </div>
  );
}
