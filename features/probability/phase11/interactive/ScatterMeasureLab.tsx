"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { JointScatter } from "../charts/JointScatter";
import {
  DEFAULT_PRODUCT_PARAMS,
  EXAMPLE_PRODUCTS,
  type Point2D,
  fmtNum,
  sampleBivariateNormal,
  sanitizeParams,
} from "../utils/bivariate";
import { computeSample2DStats } from "../utils/stats2d";

const MAX_POINTS = 80;

/** 第 56 课：长度/宽度测量散点实验室 */
export function ScatterMeasureLab() {
  const [points, setPoints] = useState<Point2D[]>(EXAMPLE_PRODUCTS);
  const [muX, setMuX] = useState(DEFAULT_PRODUCT_PARAMS.muX);
  const [muY, setMuY] = useState(DEFAULT_PRODUCT_PARAMS.muY);
  const [sigmaX, setSigmaX] = useState(DEFAULT_PRODUCT_PARAMS.sigmaX);
  const [sigmaY, setSigmaY] = useState(DEFAULT_PRODUCT_PARAMS.sigmaY);
  const [rho, setRho] = useState(DEFAULT_PRODUCT_PARAMS.rho);
  const [animStep, setAnimStep] = useState(2); // 0=仅X, 1=展开Y, 2=完整二维
  const [selected, setSelected] = useState<number | null>(null);

  const params = useMemo(() => sanitizeParams({ muX, muY, sigmaX, sigmaY, rho }), [muX, muY, sigmaX, sigmaY, rho]);
  const stats = useMemo(() => computeSample2DStats(points), [points]);

  const displayPoints = useMemo(() => {
    if (animStep === 0) {
      return points.map((p) => ({ x: p.x, y: params.muY }));
    }
    if (animStep === 1) {
      return points.map((p, i) => ({
        x: p.x,
        y: params.muY + (p.y - params.muY) * 0.45,
      }));
    }
    return points;
  }, [points, animStep, params.muY]);

  useEffect(() => {
    if (animStep >= 2) {
      return;
    }
    const t = window.setTimeout(() => setAnimStep((s) => Math.min(2, s + 1)), 900);
    return () => window.clearTimeout(t);
  }, [animStep]);

  function addPoint() {
    if (points.length >= MAX_POINTS) {
      return;
    }
    const [pt] = sampleBivariateNormal(1, params, Math.random);
    setPoints((prev) => [...prev, { x: Number(pt.x.toFixed(2)), y: Number(pt.y.toFixed(2)) }]);
    setSelected(points.length);
  }

  function removeSelected() {
    if (selected === null || points.length <= 1) {
      return;
    }
    setPoints((prev) => prev.filter((_, i) => i !== selected));
    setSelected(null);
  }

  function randomBatch() {
    const sample = sampleBivariateNormal(24, params, Math.random).map((p) => ({
      x: Number(p.x.toFixed(2)),
      y: Number(p.y.toFixed(2)),
    }));
    setPoints(sample);
    setSelected(null);
    setAnimStep(0);
  }

  function reset() {
    setPoints(EXAMPLE_PRODUCTS);
    setMuX(DEFAULT_PRODUCT_PARAMS.muX);
    setMuY(DEFAULT_PRODUCT_PARAMS.muY);
    setSigmaX(DEFAULT_PRODUCT_PARAMS.sigmaX);
    setSigmaY(DEFAULT_PRODUCT_PARAMS.sigmaY);
    setRho(DEFAULT_PRODUCT_PARAMS.rho);
    setSelected(null);
    setAnimStep(0);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        <ActionButton variant="primary" onClick={randomBatch}>
          <Sparkles className="h-4 w-4" />
          按当前参数随机生成 24 件
        </ActionButton>
        <ActionButton onClick={addPoint} disabled={points.length >= MAX_POINTS}>
          <Plus className="h-4 w-4" />
          添加一件
        </ActionButton>
        <ActionButton onClick={removeSelected} disabled={selected === null || points.length <= 1}>
          <Trash2 className="h-4 w-4" />
          删除选中
        </ActionButton>
        <ActionButton onClick={() => setAnimStep(0)}>重播一维→二维动画</ActionButton>
        <ActionButton onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          恢复示例
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs text-[#475569]">
          μ<sub>x</sub>（mm）
          <input
            type="range"
            min={98}
            max={102}
            step={0.1}
            value={muX}
            onChange={(e) => setMuX(Number(e.target.value))}
            className="mt-1 w-full"
          />
          <span className="font-semibold text-[#0F172A]">{fmtNum(muX, 1)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          μ<sub>y</sub>（mm）
          <input
            type="range"
            min={48}
            max={52}
            step={0.1}
            value={muY}
            onChange={(e) => setMuY(Number(e.target.value))}
            className="mt-1 w-full"
          />
          <span className="font-semibold text-[#0F172A]">{fmtNum(muY, 1)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          σ<sub>x</sub>（mm）
          <input
            type="range"
            min={0.1}
            max={1.2}
            step={0.05}
            value={sigmaX}
            onChange={(e) => setSigmaX(Number(e.target.value))}
            className="mt-1 w-full"
          />
          <span className="font-semibold text-[#0F172A]">{fmtNum(sigmaX, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          σ<sub>y</sub>（mm）
          <input
            type="range"
            min={0.1}
            max={1.2}
            step={0.05}
            value={sigmaY}
            onChange={(e) => setSigmaY(Number(e.target.value))}
            className="mt-1 w-full"
          />
          <span className="font-semibold text-[#0F172A]">{fmtNum(sigmaY, 2)}</span>
        </label>
        <label className="text-xs text-[#475569]">
          ρ
          <input
            type="range"
            min={-0.9}
            max={0.9}
            step={0.05}
            value={rho}
            onChange={(e) => setRho(Number(e.target.value))}
            className="mt-1 w-full"
          />
          <span className="font-semibold text-[#0F172A]">{fmtNum(rho, 2)}</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <Chip active={animStep === 0} onClick={() => setAnimStep(0)}>
          仅长度（一维）
        </Chip>
        <Chip active={animStep === 1} onClick={() => setAnimStep(1)}>
          宽度展开中
        </Chip>
        <Chip active={animStep === 2} onClick={() => setAnimStep(2)}>
          完整二维
        </Chip>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="样本件数 n" value={`${stats.n}`} tone="slate" />
        <StatCard label="样本平均长度" value={`${fmtNum(stats.meanX, 3)} mm`} tone="blue" />
        <StatCard label="样本平均宽度" value={`${fmtNum(stats.meanY, 3)} mm`} tone="blue" />
        <StatCard
          label="样本相关系数"
          value={stats.corr === null ? "—" : fmtNum(stats.corr, 3)}
          tone="green"
          hint="由当前散点实时计算"
        />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-2">
        <JointScatter
          points={displayPoints}
          highlightIndex={selected}
          meanX={stats.meanX}
          meanY={stats.meanY}
          showMeans={animStep === 2}
          xDomain={[params.muX - 3 * params.sigmaX, params.muX + 3 * params.sigmaX]}
          yDomain={[params.muY - 3 * params.sigmaY, params.muY + 3 * params.sigmaY]}
          ariaLabel="产品长度与宽度散点图"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#F1F5F9] text-[#475569]">
            <tr>
              <th className="px-3 py-2 font-medium">产品</th>
              <th className="px-3 py-2 font-medium">长度 X（mm）</th>
              <th className="px-3 py-2 font-medium">宽度 Y（mm）</th>
              <th className="px-3 py-2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr
                key={`${p.x}-${p.y}-${i}`}
                className={`border-t border-[#E2E8F0] ${selected === i ? "bg-[#EFF6FF]" : ""}`}
                onClick={() => setSelected(i)}
              >
                <td className="px-3 py-2">{String.fromCharCode(65 + (i % 26))}{i >= 26 ? i : ""}</td>
                <td className="px-3 py-2 tabular-nums">{fmtNum(p.x, 2)}</td>
                <td className="px-3 py-2 tabular-nums">{fmtNum(p.y, 2)}</td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    className="text-[#DC2626] hover:underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (points.length <= 1) return;
                      setPoints((prev) => prev.filter((_, j) => j !== i));
                      setSelected(null);
                    }}
                  >
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Notice tone="blue">
        拖动参数后点“随机生成”，新样本会按当前 μ、σ、ρ 从二维正态真实抽样。动画把“只看长度”的一维点逐步展开成平面上的二维点。
      </Notice>
    </div>
  );
}
