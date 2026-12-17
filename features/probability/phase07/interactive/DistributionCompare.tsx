"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice } from "../../phase05/interactive/ui";
import { DensityChart } from "../../phase06/charts/DensityChart";
import { HistogramChart } from "../../phase06/charts/HistogramChart";
import { makeDensity, type DensityModel } from "../../phase06/utils/continuous";
import {
  createSeededRng,
  fnum,
  histogram,
  makeNormalModel,
  sanitizeRate,
  sanitizeUniform,
  standardNormals,
  summarize,
} from "../utils/normal";

type Mode = "pdf" | "cdf" | "hist";

const MODES: { id: Mode; label: string }[] = [
  { id: "pdf", label: "概率密度" },
  { id: "cdf", label: "累积分布函数" },
  { id: "hist", label: "随机样本直方图" },
];

const SAMPLE_SIZES = [200, 2000, 20000] as const;
const BINS = 24;

interface PanelProps {
  title: string;
  accent: string;
  model: DensityModel;
  mode: Mode;
  samples: number[];
  histRange: [number, number];
  xLabel: string;
  shape: string;
  range: string;
  condition: string;
  symmetric: boolean;
  meanText: string;
  varianceText: string;
  children: ReactNode;
}

function Panel({ title, accent, model, mode, samples, histRange, xLabel, shape, range, condition, symmetric, meanText, varianceText, children }: PanelProps) {
  const bins = useMemo(() => histogram(samples, histRange[0], histRange[1], BINS), [samples, histRange]);
  const stats = useMemo(() => summarize(samples), [samples]);
  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3" aria-label={title}>
      <h4 className={`text-base font-semibold ${accent}`}>{title}</h4>
      <div className="space-y-3 rounded-lg bg-[#F8FAFC] p-3">{children}</div>
      {mode === "hist" ? (
        <HistogramChart bins={bins} mode="density" theory={model.pdf} theoryName="理论密度" xTitle={xLabel} height={240} ariaLabel={`${title}随机样本直方图`} />
      ) : (
        <DensityChart
          model={model}
          fn={mode === "cdf" ? model.cdf : undefined}
          yMax={mode === "cdf" ? 1.05 : undefined}
          yLabel={mode === "cdf" ? "F(x)=P(X≤x)" : "密度 f(x)"}
          xLabel={xLabel}
          minWidth={260}
          markers={[{ x: model.mean, label: "E(X)", color: "#16A34A" }]}
          formatReadout={
            mode === "cdf"
              ? (x) => `x = ${fnum(x, 3)}，F(x) = ${fnum(model.cdf(x), 4)}`
              : (x) => `x = ${fnum(x, 3)}，f(x) = ${fnum(model.pdf(x), 4)}`
          }
          ariaLabel={`${title}${mode === "cdf" ? "累积分布函数" : "概率密度"}曲线`}
        />
      )}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs leading-5 text-[#475569]">
        <dt className="text-[#64748B]">曲线形状</dt>
        <dd className="font-medium text-[#0F172A]">{shape}</dd>
        <dt className="text-[#64748B]">取值范围</dt>
        <dd className="font-medium text-[#0F172A]">{range}</dd>
        <dt className="text-[#64748B]">现实条件</dt>
        <dd className="font-medium text-[#0F172A]">{condition}</dd>
        <dt className="text-[#64748B]">是否对称</dt>
        <dd className="font-medium text-[#0F172A]">{symmetric ? "是（关于平均值对称）" : "否（右偏）"}</dd>
        <dt className="text-[#64748B]">理论平均值 / 方差</dt>
        <dd className="font-medium tabular-nums text-[#0F172A]">
          {meanText} / {varianceText}
        </dd>
        <dt className="text-[#64748B]">样本平均值 / 方差</dt>
        <dd className="font-medium tabular-nums text-[#166534]">
          {fnum(stats.mean, 3)} / {fnum(stats.variance, 3)}
        </dd>
      </dl>
    </section>
  );
}

/** 第 40 课：三种连续分布并排比较——可调参数，切换概率密度 / 累积分布函数 / 随机样本直方图 */
export function DistributionCompare() {
  const [mode, setMode] = useState<Mode>("pdf");
  const [mu, setMu] = useState(500);
  const [sigma, setSigma] = useState(2);
  const [a, setA] = useState(0);
  const [bRaw, setBRaw] = useState(10);
  const [lambda, setLambda] = useState(0.5);
  const [count, setCount] = useState<number>(2000);
  const [seed, setSeed] = useState(40);

  const uni = sanitizeUniform(a, bRaw);
  const rate = sanitizeRate(lambda);

  const normalModel = useMemo(() => makeNormalModel(mu, sigma), [mu, sigma]);
  const uniformModel = useMemo(() => makeDensity({ kind: "uniform", a: uni.a, b: uni.b }), [uni.a, uni.b]);
  const expModel = useMemo(() => makeDensity({ kind: "exponential", lambda: rate }), [rate]);

  // 底层随机数保持不变：拖动参数时，同一批随机数随参数平移、拉伸
  const base = useMemo(() => {
    const rng = createSeededRng(seed);
    return {
      z: standardNormals(count, rng),
      u: Array.from({ length: count }, () => rng()),
      e: Array.from({ length: count }, () => rng()),
    };
  }, [count, seed]);
  const normalSamples = useMemo(() => base.z.map((z) => mu + sigma * z), [base, mu, sigma]);
  const uniformSamples = useMemo(() => base.u.map((u) => uni.a + (uni.b - uni.a) * u), [base, uni.a, uni.b]);
  const expSamples = useMemo(() => base.e.map((e) => -Math.log(1 - Math.min(e, 0.999999999999)) / rate), [base, rate]);

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="显示内容">
          <span className="text-sm text-[#475569]">显示：</span>
          {MODES.map((item) => (
            <Chip key={item.id} active={mode === item.id} onClick={() => setMode(item.id)}>
              {item.label}
            </Chip>
          ))}
        </div>
        {mode === "hist" ? (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="样本数量">
            <span className="text-sm text-[#475569]">每种分布抽取：</span>
            {SAMPLE_SIZES.map((n) => (
              <Chip key={n} active={count === n} onClick={() => setCount(n)}>
                {n.toLocaleString("en-US")} 个
              </Chip>
            ))}
            <ActionButton onClick={() => setSeed(Math.floor(Math.random() * 4294967295))}>
              <RefreshCw className="h-4 w-4" />
              重新抽样
            </ActionButton>
          </div>
        ) : null}
        <p className="text-xs leading-5 text-[#64748B]">
          三个面板的参数互相独立：拖动滑块，曲线、平均值标记和样本统计都会实时更新；选择“随机样本直方图”可以设置样本数量。
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        <Panel
          title="正态分布 N(μ, σ²)"
          accent="text-[#1D4ED8]"
          model={normalModel}
          mode={mode}
          samples={normalSamples}
          histRange={[mu - 4 * sigma, mu + 4 * sigma]}
          xLabel="产品重量 x（克）"
          shape="钟形"
          range="全体实数"
          condition="围绕平均值上下波动"
          symmetric
          meanText={fnum(mu, 2)}
          varianceText={fnum(sigma * sigma, 3)}
        >
          <SliderField label="平均值 μ" value={mu} min={490} max={510} step={0.5} format={(v) => v.toFixed(1)} onChange={setMu} />
          <SliderField label="标准差 σ" value={sigma} min={0.5} max={6} step={0.1} format={(v) => v.toFixed(1)} onChange={setSigma} />
        </Panel>

        <Panel
          title="均匀分布 U(a, b)"
          accent="text-[#166534]"
          model={uniformModel}
          mode={mode}
          samples={uniformSamples}
          histRange={[uni.a, uni.b]}
          xLabel="等待时间 x（分钟）"
          shape="矩形"
          range={`有限区间 [${fnum(uni.a, 1)}, ${fnum(uni.b, 1)}]`}
          condition="固定区间内等可能"
          symmetric
          meanText={fnum((uni.a + uni.b) / 2, 2)}
          varianceText={fnum(((uni.b - uni.a) ** 2) / 12, 3)}
        >
          <SliderField
            label="最小值 a"
            value={a}
            min={0}
            max={10}
            step={0.5}
            format={(v) => v.toFixed(1)}
            onChange={(v) => {
              setA(v);
              if (bRaw < v + 0.5) {
                setBRaw(v + 0.5);
              }
            }}
          />
          <SliderField
            label="最大值 b（至少比 a 大 0.5）"
            value={Math.max(bRaw, a + 0.5)}
            min={0.5}
            max={20}
            step={0.5}
            format={(v) => v.toFixed(1)}
            onChange={(v) => setBRaw(Math.max(v, a + 0.5))}
          />
        </Panel>

        <Panel
          title="指数分布 Exp(λ)"
          accent="text-[#9A3412]"
          model={expModel}
          mode={mode}
          samples={expSamples}
          histRange={[0, 5 / rate]}
          xLabel="等待时间 x（小时）"
          shape="递减曲线"
          range="非负实数 [0, +∞)"
          condition="恒定速率下的等待"
          symmetric={false}
          meanText={fnum(1 / rate, 3)}
          varianceText={fnum(1 / (rate * rate), 3)}
        >
          <SliderField label="发生率 λ（次/小时）" value={rate} min={0.1} max={3} step={0.05} format={(v) => v.toFixed(2)} onChange={setLambda} />
          <p className="text-xs leading-5 text-[#64748B]">λ 越大，事件发生得越频繁，平均等待 1/λ 越短，曲线下降得越快。</p>
        </Panel>
      </div>

      <Notice tone="blue">
        从三个方面比较：曲线形状（钟形 / 矩形 / 递减）、取值范围（全体实数 / 有限区间 / 非负数）、现实条件（围绕中心波动 / 区间内等可能 / 恒定速率下的等待）。
        在“累积分布函数”模式下，三条曲线都从 0 单调上升到 1，但上升的方式不同：正态呈 S 形，均匀是直线，指数先快后慢。
      </Notice>
    </div>
  );
}
