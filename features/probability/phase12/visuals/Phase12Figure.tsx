"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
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
  ZAxis,
} from "recharts";
import { RichText } from "../../phase02/components/RichText";
import type { Phase12Figure as Phase12FigureData } from "../types";
import {
  batchStats,
  chebyshevBound,
  createRng,
  deviationCurve,
  fmt,
  generateProductLengths,
  histogram,
  repeatedSampleMeans,
  runningFrequency,
  sampleFromDist,
  standardError,
  tossCoins,
} from "../utils/statistics";

interface Phase12FigureProps {
  figure: Phase12FigureData;
  index: number;
}

function FrequencyVsN() {
  const data = useMemo(() => {
    const rng = createRng(61101);
    const tosses = tossCoins(2000, 0.5, rng);
    return runningFrequency(tosses, 120).map((p) => ({ n: p.n, freq: p.freq, theory: 0.5 }));
  }, []);
  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis domain={[0.3, 0.7]} tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <Legend />
          <ReferenceLine y={0.5} stroke="#94A3B8" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="freq" name="累计频率" stroke="#2563EB" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line type="monotone" dataKey="theory" name="理论 0.5" stroke="#94A3B8" strokeDasharray="6 4" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function LlnIntuition() {
  const rows = [
    { n: 10, err: "可能很大" },
    { n: 100, err: "通常变小" },
    { n: 1000, err: "多数靠近 0.5" },
    { n: 10000, err: "高度稳定" },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-[#64748B]">
          <tr>
            <th className="px-2 py-1">样本量 n</th>
            <th className="px-2 py-1">频率相对 0.5 的典型表现</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.n} className="border-t border-[#F1F5F9]">
              <td className="px-2 py-2 tabular-nums">{r.n}</td>
              <td className="px-2 py-2">{r.err}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ConvergenceProb() {
  const data = useMemo(() => deviationCurve([20, 50, 100, 200, 500, 1000, 2000, 5000], 0.1, 0.5, 300, 62201), []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" scale="log" type="number" domain={["dataMin", "dataMax"]} tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <Line type="monotone" dataKey="prob" name="P(|X̄−0.5|≥0.1)" stroke="#2563EB" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function EpsilonBand() {
  const data = useMemo(() => {
    const rng = createRng(62301);
    const tosses = tossCoins(800, 0.5, rng);
    return runningFrequency(tosses, 100).map((p) => ({ n: p.n, freq: p.freq, lo: 0.4, hi: 0.6 }));
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis domain={[0.2, 0.8]} tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <ReferenceLine y={0.5} stroke="#94A3B8" />
          <ReferenceLine y={0.4} stroke="#DC2626" strokeDasharray="4 4" />
          <ReferenceLine y={0.6} stroke="#DC2626" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="freq" name="频率" stroke="#2563EB" dot={false} strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChebyshevBoundFig() {
  const bound = chebyshevBound(2, 4);
  const data = [
    { name: "切比雪夫上界", value: bound },
    { name: "正态近似实际值", value: 0.0455 },
  ];
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis domain={[0, 0.3]} tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip formatter={(v) => (v === undefined ? "—" : fmt(Number(v), 4))} />
          <Bar dataKey="value" fill="#2563EB" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function TailCompare() {
  const data = useMemo(() => {
    const rng = createRng(63301);
    const samples = sampleFromDist("normal", 3000, 100, 2, rng);
    const hist = histogram(samples, 92, 108, 20);
    return hist.map((b) => ({ ...b, outside: Math.abs(b.center - 100) >= 4 }));
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 0)} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <ReferenceLine x={96} stroke="#DC2626" strokeDasharray="4 4" />
          <ReferenceLine x={104} stroke="#DC2626" strokeDasharray="4 4" />
          <Bar dataKey="count" fill="#93C5FD" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function IidVsDrift() {
  const iid = useMemo(() => generateProductLengths(200, 100, 2, "iid", 64101).map((y, i) => ({ x: i + 1, y, kind: "iid" })), []);
  const drift = useMemo(() => generateProductLengths(200, 100, 2, "drift", 64102, 5).map((y, i) => ({ x: i + 1, y, kind: "drift" })), []);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {[
        { title: "IID", data: iid, color: "#2563EB" },
        { title: "均值漂移", data: drift, color: "#EA580C" },
      ].map((panel) => (
        <div key={panel.title}>
          <p className="mb-1 text-xs font-medium text-[#64748B]">{panel.title}</p>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 4, right: 4, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" dataKey="x" tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis type="number" dataKey="y" domain={[92, 112]} tick={{ fontSize: 10, fill: "#64748B" }} />
                <ZAxis range={[30, 30]} />
                <Scatter data={panel.data} fill={panel.color} isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </div>
  );
}

function BatchMeans() {
  const data = useMemo(() => {
    const lengths = generateProductLengths(1000, 100, 2, "drift", 64201, 6);
    return batchStats(lengths, 100).map((b) => ({ batch: b.batch, mean: b.mean }));
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="batch" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <ReferenceLine y={100} stroke="#94A3B8" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="mean" name="批均值" stroke="#EA580C" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function SampleMeanHist() {
  const data = useMemo(() => {
    const means = repeatedSampleMeans(100, 500, 100, 2, 65101);
    return histogram(means, 99, 101, 18).map((b) => ({ center: b.center, count: b.count }));
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 2)} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <ReferenceLine x={100} stroke="#64748B" strokeDasharray="4 4" />
          <Bar dataKey="count" fill="#86EFAC" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SeVsN() {
  const data = [10, 30, 50, 100, 500, 1000].map((n) => ({ n, se: standardError(2, n) }));
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" scale="log" type="number" domain={[10, 1000]} tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip formatter={(v) => (v === undefined ? "—" : `${fmt(Number(v), 3)} mm`)} />
          <Line type="monotone" dataKey="se" name="SE=σ/√n" stroke="#EA580C" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function renderFigure(id: Phase12FigureData["id"]) {
  switch (id) {
    case "frequency-vs-n":
      return <FrequencyVsN />;
    case "lln-intuition":
      return <LlnIntuition />;
    case "convergence-prob":
      return <ConvergenceProb />;
    case "epsilon-band":
      return <EpsilonBand />;
    case "chebyshev-bound":
      return <ChebyshevBoundFig />;
    case "tail-compare":
      return <TailCompare />;
    case "iid-vs-drift":
      return <IidVsDrift />;
    case "batch-means":
      return <BatchMeans />;
    case "sample-mean-hist":
      return <SampleMeanHist />;
    case "se-vs-n":
      return <SeVsN />;
    default:
      return null;
  }
}

export function Phase12Figure({ figure, index }: Phase12FigureProps) {
  return (
    <figure className="rounded-xl border border-[#E2E8F0] bg-white p-4">
      <figcaption className="mb-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          图 {index}：{figure.title}
        </p>
        <p className="mt-1 text-sm leading-7 text-[#475569]">
          <RichText text={figure.caption} />
        </p>
      </figcaption>
      {renderFigure(figure.id)}
    </figure>
  );
}
