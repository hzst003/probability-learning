"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RichText } from "../../phase02/components/RichText";
import type { Phase13Figure as Phase13FigureData } from "../types";
import { compareBinomialNormal } from "../utils/binomial-normal";
import { runPiBatch } from "../utils/monte-carlo";
import {
  createRng,
  fmt,
  histogram,
  overlayNormalCurve,
  repeatedMeans,
  sampleFromPopulation,
  standardError,
} from "../utils/statistics";

interface Phase13FigureProps {
  figure: Phase13FigureData;
  index: number;
}

function CltSkewToBell() {
  const data = useMemo(() => {
    const means = repeatedMeans("skewed", 30, 800, 100, 2, createRng(66101));
    const se = standardError(2, 30);
    const bins = histogram(means, 100 - 4 * se, 100 + 4 * se, 20);
    return overlayNormalCurve(bins, 100, se, means.length);
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 2)} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <Legend />
          <ReferenceLine x={100} stroke="#94A3B8" strokeDasharray="4 4" />
          <Bar dataKey="count" name="样本均值频数" fill="#86EFAC" isAnimationActive={false} />
          <Line type="monotone" dataKey="theory" name="理论正态" stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function CltSeShrink() {
  const rows = [
    { n: 10, se: standardError(2, 10) },
    { n: 30, se: standardError(2, 30) },
    { n: 100, se: standardError(2, 100) },
    { n: 1000, se: standardError(2, 1000) },
  ];
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip formatter={(v) => (v === undefined ? "—" : fmt(Number(v), 4))} />
          <Line type="monotone" dataKey="se" name="SE=σ/√n" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function NVsSe() {
  const data = useMemo(() => {
    const xs = [10, 20, 30, 50, 100, 200, 500, 1000];
    return xs.map((n) => ({ n, se: standardError(2, n) }));
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <Line type="monotone" dataKey="se" name="标准误" stroke="#2563EB" strokeWidth={2} dot isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function FourNCompare() {
  const charts = useMemo(() => {
    const rng = createRng(67101);
    return [10, 30, 100, 1000].map((n) => {
      const means = repeatedMeans("skewed", n, 400, 100, 2, rng);
      const se = standardError(2, n);
      return {
        n,
        hist: histogram(means, 100 - 4 * se, 100 + 4 * se, 16).map((b) => ({ center: b.center, count: b.count })),
      };
    });
  }, []);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {charts.map((c) => (
        <div key={c.n} className="h-[180px]">
          <p className="mb-1 text-xs text-[#64748B]">n={c.n}</p>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={c.hist}>
              <XAxis dataKey="center" hide />
              <YAxis hide />
              <Bar dataKey="count" fill="#93C5FD" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ))}
    </div>
  );
}

function BinomVsNormal() {
  const data = useMemo(() => compareBinomialNormal(1000, 0.95), []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="k" tick={{ fontSize: 10, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="exact" name="精确二项" fill="#93C5FD" isAnimationActive={false} />
          <Line type="monotone" dataKey="density" name="正态密度" stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function ContinuityCorrection() {
  const rows = [
    { method: "精确 P(X≤930)", value: "用二项 CDF" },
    { method: "无修正近似", value: "Φ((930−μ)/σ)" },
    { method: "连续性修正", value: "Φ((930.5−μ)/σ)" },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-[#64748B]">
          <tr>
            <th className="px-2 py-1">方法</th>
            <th className="px-2 py-1">做法</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.method} className="border-t border-[#F1F5F9]">
              <td className="px-2 py-2">{r.method}</td>
              <td className="px-2 py-2">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-[#64748B]">μ=np=950，σ=√[np(1−p)]≈6.89。连续性修正把离散台阶接到连续曲线。</p>
    </div>
  );
}

function PiDartboard() {
  const points = useMemo(() => runPiBatch(800, createRng(69101)).points, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis type="number" dataKey="x" domain={[-1.05, 1.05]} tick={{ fontSize: 10, fill: "#64748B" }} />
          <YAxis type="number" dataKey="y" domain={[-1.05, 1.05]} tick={{ fontSize: 10, fill: "#64748B" }} />
          <Scatter data={points.filter((p) => p.inside)} fill="#86EFAC" name="圆内" isAnimationActive={false} />
          <Scatter data={points.filter((p) => !p.inside)} fill="#FCA5A5" name="圆外" isAnimationActive={false} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

function McErrorVsN() {
  const data = useMemo(() => {
    const rng = createRng(69201);
    const truth = 0.5;
    let hits = 0;
    const out: { n: number; err: number; se: number }[] = [];
    for (let n = 1; n <= 5000; n += 1) {
      if (rng() < truth) hits += 1;
      if (n === 10 || n === 50 || n === 100 || n === 500 || n === 1000 || n === 2000 || n === 5000) {
        const p = hits / n;
        out.push({ n, err: Math.abs(p - truth), se: Math.sqrt((p * (1 - p)) / n) });
      }
    }
    return out;
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="err" name="|估计−真实|" stroke="#F97316" strokeWidth={2} isAnimationActive={false} />
          <Line type="monotone" dataKey="se" name="估计 SE" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function LlnPath() {
  const data = useMemo(() => {
    const rng = createRng(70101);
    let sum = 0;
    const out: { n: number; mean: number }[] = [];
    for (let i = 1; i <= 2000; i += 1) {
      sum += sampleFromPopulation("skewed", 100, 2, rng);
      if (i <= 60 || i % 20 === 0) out.push({ n: i, mean: sum / i });
    }
    return out;
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#64748B" }} />
          <ReferenceLine y={100} stroke="#94A3B8" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="mean" name="累计平均" stroke="#2563EB" dot={false} strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function CltVsLln() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-[#64748B]">
          <tr>
            <th className="px-2 py-1">定律</th>
            <th className="px-2 py-1">关注什么</th>
            <th className="px-2 py-1">一句话</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-[#F1F5F9]">
            <td className="px-2 py-2">大数定律</td>
            <td className="px-2 py-2">X̄ 靠近 μ</td>
            <td className="px-2 py-2">平均越来越稳地对准期望</td>
          </tr>
          <tr className="border-t border-[#F1F5F9]">
            <td className="px-2 py-2">中心极限定理</td>
            <td className="px-2 py-2">X̄ 的分布形状</td>
            <td className="px-2 py-2">充分大时，抽样分布近似正态</td>
          </tr>
          <tr className="border-t border-[#F1F5F9]">
            <td className="px-2 py-2">蒙特卡洛</td>
            <td className="px-2 py-2">用频率估概率</td>
            <td className="px-2 py-2">复杂事件用大量模拟逼近</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function renderFigure(id: Phase13FigureData["id"]) {
  switch (id) {
    case "clt-skew-to-bell":
      return <CltSkewToBell />;
    case "clt-se-shrink":
      return <CltSeShrink />;
    case "n-vs-se":
      return <NVsSe />;
    case "four-n-compare":
      return <FourNCompare />;
    case "binom-vs-normal":
      return <BinomVsNormal />;
    case "continuity-correction":
      return <ContinuityCorrection />;
    case "pi-dartboard":
      return <PiDartboard />;
    case "mc-error-vs-n":
      return <McErrorVsN />;
    case "lln-path":
      return <LlnPath />;
    case "clt-vs-lln":
      return <CltVsLln />;
    default:
      return null;
  }
}

export function Phase13Figure({ figure, index }: Phase13FigureProps) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          图 {index}：{figure.title}
        </p>
      </div>
      <div className="p-4">{renderFigure(figure.id)}</div>
      <figcaption className="border-t border-[#E2E8F0] px-4 py-3 text-sm leading-7 text-[#475569]">
        <RichText text={figure.caption} />
      </figcaption>
    </figure>
  );
}
