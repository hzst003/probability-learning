"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { DensityHeatmap } from "../charts/DensityHeatmap";
import { DensitySurface } from "../charts/DensitySurface";
import {
  DEFAULT_PASS_RECT,
  DEFAULT_PRODUCT_PARAMS,
  bivariateNormalPdf,
  fmtNum,
  fmtPct,
  sanitizeParams,
} from "../utils/bivariate";
import { rectProb, totalMassApprox } from "../utils/integration2d";

/** 第 57 课：联合密度参数实验室 */
export function JointDensityLab() {
  const [muX, setMuX] = useState(DEFAULT_PRODUCT_PARAMS.muX);
  const [muY, setMuY] = useState(DEFAULT_PRODUCT_PARAMS.muY);
  const [sigmaX, setSigmaX] = useState(DEFAULT_PRODUCT_PARAMS.sigmaX);
  const [sigmaY, setSigmaY] = useState(DEFAULT_PRODUCT_PARAMS.sigmaY);
  const [rho, setRho] = useState(DEFAULT_PRODUCT_PARAMS.rho);
  const [showSurface, setShowSurface] = useState(true);

  const params = useMemo(() => sanitizeParams({ muX, muY, sigmaX, sigmaY, rho }), [muX, muY, sigmaX, sigmaY, rho]);

  const peak = useMemo(() => bivariateNormalPdf(params.muX, params.muY, params), [params]);
  const mass = useMemo(() => totalMassApprox(params, 5, 48), [params]);
  const pass = useMemo(() => rectProb(params, DEFAULT_PASS_RECT, 64, 64), [params]);

  function reset() {
    setMuX(DEFAULT_PRODUCT_PARAMS.muX);
    setMuY(DEFAULT_PRODUCT_PARAMS.muY);
    setSigmaX(DEFAULT_PRODUCT_PARAMS.sigmaX);
    setSigmaY(DEFAULT_PRODUCT_PARAMS.sigmaY);
    setRho(DEFAULT_PRODUCT_PARAMS.rho);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs text-[#475569]">
          μ<sub>x</sub>（mm）
          <input type="range" min={98.5} max={101.5} step={0.05} value={muX} onChange={(e) => setMuX(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(muX, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          μ<sub>y</sub>（mm）
          <input type="range" min={48.5} max={51.5} step={0.05} value={muY} onChange={(e) => setMuY(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(muY, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          σ<sub>x</sub>（mm）
          <input type="range" min={0.15} max={1.0} step={0.01} value={sigmaX} onChange={(e) => setSigmaX(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(sigmaX, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          σ<sub>y</sub>（mm）
          <input type="range" min={0.15} max={1.0} step={0.01} value={sigmaY} onChange={(e) => setSigmaY(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(sigmaY, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          ρ
          <input type="range" min={-0.9} max={0.9} step={0.05} value={rho} onChange={(e) => setRho(Number(e.target.value))} className="mt-1 w-full" />
          <span className="font-semibold text-[#0F172A]">{fmtNum(rho, 2)}</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <ActionButton variant="primary" onClick={() => setShowSurface((v) => !v)}>
          {showSurface ? "隐藏三维曲面" : "显示三维曲面"}
        </ActionButton>
        <ActionButton onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          恢复默认参数
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="峰值密度 f(μx,μy)" value={fmtNum(peak, 4)} tone="blue" hint="中心点处的密度值（不是概率）" />
        <StatCard label="μ±5σ 矩形积分" value={fmtPct(mass)} tone="green" hint="应接近 100%（归一化检验）" />
        <StatCard label="合格矩形概率" value={fmtPct(pass.value)} tone="green" hint="99.5–100.5 × 49.5–50.5" />
        <StatCard label="不合格概率" value={fmtPct(1 - pass.value)} tone="orange" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-2">
          <p className="mb-1 px-2 text-sm font-semibold text-[#0F172A]">二维密度热力图</p>
          <DensityHeatmap params={params} showPassRegion />
        </div>
        {showSurface ? (
          <div>
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">三维概率密度曲面</p>
            <DensitySurface params={params} />
          </div>
        ) : (
          <Notice tone="blue">三维曲面已隐藏，便于专注热力图与合格区域（绿色半透明矩形）。</Notice>
        )}
      </div>

      <Notice tone="blue">
        密度 f(x,y) 本身不是概率；小矩形 Δx×Δy 上的概率约等于 f(x,y)·Δx·Δy。绿色区域为尺寸同时合格的矩形。μ±5σ
        积分用于检查数值归一化，当前约 {fmtPct(mass)}。{pass.meta.note}
      </Notice>
    </div>
  );
}
