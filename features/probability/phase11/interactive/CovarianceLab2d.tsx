"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { MeanLinesOverlay } from "../charts/MeanLinesOverlay";
import { fmtNum, theoreticalCov } from "../utils/bivariate";
import {
  CORR_PRESET_RHO,
  type CorrelationPreset,
  computeSample2DStats,
  describeCorr,
  generateLengthWidthPairs,
} from "../utils/stats2d";

/** 第 60 课：期望、协方差与相关系数实验室 */
export function CovarianceLab2d() {
  const [preset, setPreset] = useState<CorrelationPreset>("positive");
  const [n, setN] = useState(80);
  const [seed, setSeed] = useState(60012);
  const [animTick, setAnimTick] = useState(0);

  const targetRho = CORR_PRESET_RHO[preset];
  const points = useMemo(() => {
    void animTick;
    return generateLengthWidthPairs(n, targetRho, seed);
  }, [n, targetRho, seed, animTick]);

  const stats = useMemo(() => computeSample2DStats(points), [points]);
  const theoryCov = theoreticalCov({ muX: 100, muY: 50, sigmaX: 0.4, sigmaY: 0.3, rho: targetRho });
  const desc = describeCorr(stats.corr);

  useEffect(() => {
    // 切换预设时做一次短暂“刷新动画”感
    setAnimTick((t) => t + 1);
  }, [preset]);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        <Chip active={preset === "positive"} onClick={() => setPreset("positive")}>
          正相关（目标 ρ=0.85）
        </Chip>
        <Chip active={preset === "negative"} onClick={() => setPreset("negative")}>
          负相关（目标 ρ=−0.85）
        </Chip>
        <Chip active={preset === "nearZero"} onClick={() => setPreset("nearZero")}>
          接近零相关
        </Chip>
        <ActionButton variant="primary" onClick={() => setSeed((s) => (s + 8861) >>> 0)}>
          <Sparkles className="h-4 w-4" />
          动画刷新样本
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPreset("positive");
            setN(80);
            setSeed(60012);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复
        </ActionButton>
      </div>

      <label className="block text-xs text-[#475569]">
        样本数 n
        <input type="range" min={20} max={200} step={5} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-1 w-full max-w-md" />
        <span className="ml-2 font-semibold text-[#0F172A]">{n}</span>
      </label>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Ê(X)=x̄" value={`${fmtNum(stats.meanX, 3)} mm`} tone="blue" />
        <StatCard label="Ê(Y)=ȳ" value={`${fmtNum(stats.meanY, 3)} mm`} tone="blue" />
        <StatCard
          label="样本协方差"
          value={stats.cov === null ? "—" : fmtNum(stats.cov, 4)}
          tone={desc.tone}
          hint={`理论 Cov≈${fmtNum(theoryCov, 4)}`}
        />
        <StatCard label="样本相关系数 ρ̂" value={stats.corr === null ? "—" : fmtNum(stats.corr, 3)} tone={desc.tone} />
        <StatCard label="数据中心点" value={`(${fmtNum(stats.center.x, 2)}, ${fmtNum(stats.center.y, 2)})`} tone="slate" />
      </div>

      <div
        className="rounded-xl border border-[#E2E8F0] bg-white p-2 transition-opacity duration-500"
        key={`${preset}-${seed}`}
        style={{ animation: "none" }}
      >
        <p className="mb-1 px-2 text-sm font-semibold text-[#0F172A]">长度与宽度散点 + 均值十字线</p>
        <MeanLinesOverlay
          points={points}
          meanX={stats.meanX}
          meanY={stats.meanY}
          ariaLabel="协方差实验室散点图"
        />
      </div>

      <Notice tone={desc.tone === "orange" ? "orange" : desc.tone === "red" ? "red" : desc.tone === "green" ? "green" : "blue"}>
        {desc.label}。生产解释：若长度与宽度正相关，模具磨损或温度漂移可能同时拉长两个尺寸；负相关则可能来自材料拉伸此消彼长。
      </Notice>
      <Notice tone="blue">
        公式：Cov(X,Y)=E[(X−EX)(Y−EY)]=E(XY)−E(X)E(Y)；ρ=Cov/(σ<sub>X</sub>σ<sub>Y</sub>)。页面上的 Cov 与 ρ 一律由当前样本重算，不是写死的目标值。
      </Notice>
    </div>
  );
}
