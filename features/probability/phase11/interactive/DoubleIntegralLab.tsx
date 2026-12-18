"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { createSeededRng } from "../../phase06/utils/continuous";
import { DensityHeatmap } from "../charts/DensityHeatmap";
import { JointScatter } from "../charts/JointScatter";
import {
  DEFAULT_PASS_RECT,
  DEFAULT_PRODUCT_PARAMS,
  fmtNum,
  fmtPct,
  sampleBivariateNormal,
} from "../utils/bivariate";
import { diskProb, monteCarloRectProb, rectProb } from "../utils/integration2d";

/** 第 58 课：二重积分与 Monte Carlo 实验室 */
export function DoubleIntegralLab() {
  const [a, setA] = useState<number>(DEFAULT_PASS_RECT.a);
  const [b, setB] = useState<number>(DEFAULT_PASS_RECT.b);
  const [c, setC] = useState<number>(DEFAULT_PASS_RECT.c);
  const [d, setD] = useState<number>(DEFAULT_PASS_RECT.d);
  const [mcN, setMcN] = useState(5000);
  const [mcSeed, setMcSeed] = useState(20260317);
  const [showDisk, setShowDisk] = useState(false);

  const params = DEFAULT_PRODUCT_PARAMS;
  const rect = useMemo(() => ({ a, b, c, d }), [a, b, c, d]);

  const integral = useMemo(() => rectProb(params, rect, 72, 72), [rect]);
  const mc = useMemo(() => monteCarloRectProb(mcN, params, rect, mcSeed), [mcN, rect, mcSeed]);
  const disk = useMemo(
    () => diskProb(params, { cx: params.muX, cy: params.muY, r: 0.55 }, 64, 64),
    [],
  );

  const cloud = useMemo(
    () => sampleBivariateNormal(350, params, createSeededRng(mcSeed)),
    [mcSeed],
  );

  function reset() {
    setA(DEFAULT_PASS_RECT.a);
    setB(DEFAULT_PASS_RECT.b);
    setC(DEFAULT_PASS_RECT.c);
    setD(DEFAULT_PASS_RECT.d);
    setMcN(5000);
    setMcSeed(20260317);
  }

  const pass = integral.value;
  const fail = 1 - pass;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <p className="text-sm leading-7 text-[#475569]">
        拖动矩形四条边，实时用嵌套 Simpson 计算 ∬<sub>D</sub> f(x,y) dx dy，并用 Monte Carlo 抽样验证。
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs text-[#475569]">
          左边界 a（mm）
          <input type="range" min={98.8} max={100.2} step={0.05} value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(a, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          右边界 b（mm）
          <input type="range" min={99.8} max={101.2} step={0.05} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(b, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          下边界 c（mm）
          <input type="range" min={48.8} max={50.2} step={0.05} value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(c, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          上边界 d（mm）
          <input type="range" min={49.8} max={51.2} step={0.05} value={d} onChange={(e) => setD(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(d, 2)}</span>
        </label>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-[#475569]">
          Monte Carlo 样本数 n
          <input type="range" min={500} max={20000} step={500} value={mcN} onChange={(e) => setMcN(Number(e.target.value))} className="mt-1 w-full min-w-[180px]" />
          <span className="font-semibold text-[#0F172A]">{mcN}</span>
        </label>
        <ActionButton variant="primary" onClick={() => setMcSeed((s) => (s + 9973) >>> 0)}>
          <Sparkles className="h-4 w-4" />
          重新抽样
        </ActionButton>
        <ActionButton onClick={() => setShowDisk((v) => !v)}>{showDisk ? "隐藏圆域概率" : "显示圆域示教"}</ActionButton>
        <ActionButton onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          恢复
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="二重积分合格概率" value={fmtPct(pass)} tone="green" hint="嵌套 Simpson" />
        <StatCard label="不合格概率" value={fmtPct(fail)} tone="orange" />
        <StatCard label="MC 命中 / 总数" value={`${mc.hits} / ${mc.n}`} tone="blue" />
        <StatCard
          label="MC 合格率"
          value={fmtPct(mc.rate)}
          tone="blue"
          hint={`|积分−MC|=${fmtPct(Math.abs(pass - mc.rate))}`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-2">
          <p className="mb-1 px-2 text-sm font-semibold text-[#0F172A]">密度热力 + 合格矩形</p>
          <DensityHeatmap params={params} passRect={rect} showPassRegion />
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-2">
          <p className="mb-1 px-2 text-sm font-semibold text-[#0F172A]">Monte Carlo 样本云（示意）</p>
          <JointScatter
            points={cloud}
            passRect={rect}
            xDomain={[98.5, 101.5]}
            yDomain={[48.5, 51.5]}
            ariaLabel="Monte Carlo 样本散点"
          />
        </div>
      </div>

      {showDisk ? (
        <Notice tone="green">
          示教圆域：以 (μ<sub>x</sub>, μ<sub>y</sub>) 为圆心、半径 0.55 mm 的圆盘概率 ≈ {fmtPct(disk.value)}。{disk.meta.note}
        </Notice>
      ) : null}

      <Notice tone="blue">
        数值结果：∫∫_D f = {fmtNum(pass, 6)}。{integral.meta.note} Monte Carlo 用真实二维正态抽样，种子={mc.seed}。
      </Notice>
    </div>
  );
}
