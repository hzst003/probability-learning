"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RotateCcw } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import {
  appendHistory,
  emptyEstimate,
  mcSe,
  piEstimateFromHits,
  piTruth,
  productPassTheory,
  runCoinBatch,
  runInBatches,
  runPiBatch,
  runProductBatch,
  type HistoryPoint,
  type McEstimate,
  type ProductSpec,
} from "../utils/monte-carlo";
import { fmt, fmtPct } from "../utils/statistics";

type Tab = "pi" | "coin" | "product";

const PRODUCT: ProductSpec = {
  lengthMu: 100,
  lengthSigma: 1.2,
  widthMu: 50,
  widthSigma: 0.8,
  lengthLo: 97,
  lengthHi: 103,
  widthLo: 48,
  widthHi: 52,
};

/** 第 69 课：蒙特卡洛实验室 */
export function MonteCarloLab() {
  const [tab, setTab] = useState<Tab>("pi");
  const [busy, setBusy] = useState(false);

  // π
  const [piEst, setPiEst] = useState<McEstimate>(emptyEstimate());
  const [piPoints, setPiPoints] = useState<{ x: number; y: number; inside: boolean }[]>([]);
  const [piHist, setPiHist] = useState<HistoryPoint[]>([]);

  // coin
  const [coinP] = useState(0.5);
  const [coinEst, setCoinEst] = useState<McEstimate>(emptyEstimate());
  const [coinHist, setCoinHist] = useState<HistoryPoint[]>([]);

  // product
  const [prodEst, setProdEst] = useState<McEstimate>(emptyEstimate());
  const [prodPoints, setProdPoints] = useState<{ length: number; width: number; pass: boolean }[]>([]);
  const [prodHist, setProdHist] = useState<HistoryPoint[]>([]);

  const prodTruth = useMemo(() => productPassTheory(PRODUCT), []);

  async function runPi(count: number) {
    setBusy(true);
    let hitsAcc = 0;
    let nAcc = 0;
    const collected: { x: number; y: number; inside: boolean }[] = [];
    await runInBatches(count, 2000, (batch, rng) => {
      const { hits, points } = runPiBatch(batch, rng);
      hitsAcc += hits;
      nAcc += batch;
      collected.push(...points);
      const estimate = piEstimateFromHits(hitsAcc, nAcc);
      const se = mcSe(estimate / 4, nAcc); // hits ratio SE, then ×4 for π scale roughly shown separately
      const next: McEstimate = {
        n: nAcc,
        hits: hitsAcc,
        estimate,
        se: 4 * se,
        error: Math.abs(estimate - Math.PI),
      };
      setPiEst(next);
      setPiHist((h) => appendHistory(h, nAcc, estimate, Math.PI));
    });
    setPiPoints(collected.slice(-2000));
    setBusy(false);
  }

  async function runCoin(count: number) {
    setBusy(true);
    let hitsAcc = coinEst.hits;
    let nAcc = coinEst.n;
    await runInBatches(count, 5000, (batch, rng) => {
      const hits = runCoinBatch(batch, coinP, rng);
      hitsAcc += hits;
      nAcc += batch;
      const estimate = hitsAcc / nAcc;
      const rebuilt: McEstimate = {
        n: nAcc,
        hits: hitsAcc,
        estimate,
        se: mcSe(estimate, nAcc),
        error: Math.abs(estimate - coinP),
      };
      setCoinEst(rebuilt);
      setCoinHist((h) => appendHistory(h, nAcc, estimate, coinP));
    });
    setBusy(false);
  }

  async function runProduct(count: number) {
    setBusy(true);
    let hitsAcc = prodEst.hits;
    let nAcc = prodEst.n;
    const collected: { length: number; width: number; pass: boolean }[] = [];
    await runInBatches(count, 2000, (batch, rng) => {
      const { hits, points } = runProductBatch(batch, PRODUCT, rng);
      hitsAcc += hits;
      nAcc += batch;
      collected.push(...points);
      const estimate = hitsAcc / nAcc;
      const rebuilt: McEstimate = {
        n: nAcc,
        hits: hitsAcc,
        estimate,
        se: mcSe(estimate, nAcc),
        error: Math.abs(estimate - prodTruth),
      };
      setProdEst(rebuilt);
      setProdHist((h) => appendHistory(h, nAcc, estimate, prodTruth));
    });
    setProdPoints((prev) => [...prev, ...collected].slice(-2000));
    setBusy(false);
  }

  function resetCurrent() {
    if (tab === "pi") {
      setPiEst(emptyEstimate());
      setPiPoints([]);
      setPiHist([]);
    } else if (tab === "coin") {
      setCoinEst(emptyEstimate());
      setCoinHist([]);
    } else {
      setProdEst(emptyEstimate());
      setProdPoints([]);
      setProdHist([]);
    }
  }

  const runSizes = [10, 100, 1000, 10000] as const;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        每次模拟使用真实伪随机数；答案不会写死。大次数分批执行以免卡住界面。估计误差不会保证每一步都单调变小。
      </Notice>

      <div className="flex flex-wrap gap-2">
        <Chip active={tab === "pi"} onClick={() => setTab("pi")}>
          实验 A：圆周率
        </Chip>
        <Chip active={tab === "coin"} onClick={() => setTab("coin")}>
          实验 B：硬币
        </Chip>
        <Chip active={tab === "product"} onClick={() => setTab("product")}>
          实验 C：产品合格率
        </Chip>
      </div>

      <div className="flex flex-wrap gap-2">
        {runSizes.map((size) => (
          <ActionButton
            key={size}
            variant="primary"
            disabled={busy}
            onClick={() => {
              if (tab === "pi") void runPi(size);
              else if (tab === "coin") void runCoin(size);
              else void runProduct(size);
            }}
          >
            模拟 {size} 次
          </ActionButton>
        ))}
        <ActionButton disabled={busy} onClick={resetCurrent}>
          <RotateCcw className="h-4 w-4" />
          重置实验
        </ActionButton>
      </div>

      {tab === "pi" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="模拟次数 N" value={piEst.n} tone="slate" />
            <StatCard label="圆内点数 M" value={piEst.hits} tone="slate" />
            <StatCard label="估计 π = 4M/N" value={fmt(piEst.estimate, 6)} tone="green" />
            <StatCard label="真实 π" value={fmt(piTruth(), 6)} tone="blue" />
            <StatCard label="|估计−真实|" value={piEst.n ? fmt(piEst.error, 6) : "—"} tone="orange" />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="mb-1 text-sm font-semibold text-[#0F172A]">随机点散点图（正方形内切圆）</p>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" dataKey="x" domain={[-1.05, 1.05]} tick={{ fontSize: 10, fill: "#64748B" }} />
                    <YAxis type="number" dataKey="y" domain={[-1.05, 1.05]} tick={{ fontSize: 10, fill: "#64748B" }} />
                    <Tooltip />
                    <Scatter data={piPoints.filter((p) => p.inside)} fill="#86EFAC" name="圆内" isAnimationActive={false} />
                    <Scatter data={piPoints.filter((p) => !p.inside)} fill="#FCA5A5" name="圆外" isAnimationActive={false} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
            <HistoryPanel data={piHist} label="π 估计随 N 变化" />
          </div>
        </>
      ) : null}

      {tab === "coin" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="模拟次数 N" value={coinEst.n} tone="slate" />
            <StatCard label="正面次数 M" value={coinEst.hits} tone="slate" />
            <StatCard label="估计概率" value={coinEst.n ? fmtPct(coinEst.estimate, 3) : "—"} tone="green" />
            <StatCard label="真实概率" value={fmtPct(coinP, 1)} tone="blue" />
            <StatCard label="|估计−真实|" value={coinEst.n ? fmt(coinEst.error, 4) : "—"} hint={coinEst.n ? `SE≈${fmt(coinEst.se, 4)}` : undefined} tone="orange" />
          </div>
          <HistoryPanel data={coinHist} label="正面频率随 N 变化" />
        </>
      ) : null}

      {tab === "product" ? (
        <>
          <p className="text-sm text-[#475569]">
            长度 ~ N(100, 1.2²)，合格 [97,103]；宽度 ~ N(50, 0.8²)，合格 [48,52]；二者独立。理论合格率 = P(长度合格)×P(宽度合格)。
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="模拟次数 N" value={prodEst.n} tone="slate" />
            <StatCard label="合格次数 M" value={prodEst.hits} tone="slate" />
            <StatCard label="模拟合格率" value={prodEst.n ? fmtPct(prodEst.estimate, 3) : "—"} tone="green" />
            <StatCard label="理论合格率" value={fmtPct(prodTruth, 3)} tone="blue" />
            <StatCard label="|估计−理论|" value={prodEst.n ? fmt(prodEst.error, 4) : "—"} hint={prodEst.n ? `SE≈${fmt(prodEst.se, 4)}` : undefined} tone="orange" />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="mb-1 text-sm font-semibold text-[#0F172A]">长度–宽度散点（绿=合格区）</p>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" dataKey="length" name="长度" domain={[94, 106]} tick={{ fontSize: 10, fill: "#64748B" }} />
                    <YAxis type="number" dataKey="width" name="宽度" domain={[46, 54]} tick={{ fontSize: 10, fill: "#64748B" }} />
                    <Tooltip />
                    <ReferenceArea
                      x1={PRODUCT.lengthLo}
                      x2={PRODUCT.lengthHi}
                      y1={PRODUCT.widthLo}
                      y2={PRODUCT.widthHi}
                      fill="#BBF7D0"
                      fillOpacity={0.35}
                    />
                    <Scatter data={prodPoints} isAnimationActive={false}>
                      {prodPoints.map((p, i) => (
                        <Cell key={i} fill={p.pass ? "#16A34A" : "#F87171"} />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
            <HistoryPanel data={prodHist} label="合格率估计随 N 变化" />
          </div>
        </>
      ) : null}

      {busy ? <p className="text-xs text-[#64748B]">正在分批模拟…</p> : null}
    </div>
  );
}

function HistoryPanel({ data, label }: { data: HistoryPoint[]; label: string }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
      <p className="mb-1 text-sm font-semibold text-[#0F172A]">{label}</p>
      <div className="h-[280px]">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[#94A3B8]">尚未模拟</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} domain={["auto", "auto"]} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="estimate" name="估计" stroke="#2563EB" dot={false} strokeWidth={2} isAnimationActive={false} />
              <Line type="monotone" dataKey="truth" name="理论" stroke="#94A3B8" strokeDasharray="4 4" dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
