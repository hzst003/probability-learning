"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RotateCcw, Sparkles } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { histogram } from "../../phase06/utils/continuous";
import { JointScatter } from "../charts/JointScatter";
import { fmtNum } from "../utils/bivariate";
import { computeSample2DStats, generateEquipmentYield } from "../utils/stats2d";

type Mode = "independent" | "sharedFactor";

/** 第 59 课：独立性对比实验室 */
export function IndependenceLab() {
  const [mode, setMode] = useState<Mode>("independent");
  const [rho, setRho] = useState(0.75);
  const [n, setN] = useState(120);
  const [seed, setSeed] = useState(59001);

  const points = useMemo(() => generateEquipmentYield(mode, n, seed, rho), [mode, n, seed, rho]);
  const stats = useMemo(() => computeSample2DStats(points), [points]);

  const histX = useMemo(() => {
    const xs = points.map((p) => p.x);
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    return histogram(xs, lo, hi, 10).map((b) => ({ name: `${fmtNum(b.lo, 0)}`, count: b.count }));
  }, [points]);

  const histY = useMemo(() => {
    const ys = points.map((p) => p.y);
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    return histogram(ys, lo, hi, 10).map((b) => ({ name: `${fmtNum(b.lo, 0)}`, count: b.count }));
  }, [points]);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        <Chip active={mode === "independent"} onClick={() => setMode("independent")}>
          情况一：独立运行（ρ≈0）
        </Chip>
        <Chip active={mode === "sharedFactor"} onClick={() => setMode("sharedFactor")}>
          情况二：共同环境因素
        </Chip>
        <ActionButton variant="primary" onClick={() => setSeed((s) => (s + 7919) >>> 0)}>
          <Sparkles className="h-4 w-4" />
          重新抽样
        </ActionButton>
        <ActionButton
          onClick={() => {
            setMode("independent");
            setRho(0.75);
            setN(120);
            setSeed(59001);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复
        </ActionButton>
      </div>

      {mode === "sharedFactor" ? (
        <label className="block text-xs text-[#475569]">
          共因相关强度 ρ
          <input type="range" min={0} max={0.95} step={0.05} value={rho} onChange={(e) => setRho(Number(e.target.value))} className="mt-1 w-full max-w-md" />
          <span className="ml-2 font-semibold text-[#0F172A]">{fmtNum(rho, 2)}</span>
        </label>
      ) : null}

      <label className="block text-xs text-[#475569]">
        样本天数 n
        <input type="range" min={40} max={300} step={10} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-1 w-full max-w-md" />
        <span className="ml-2 font-semibold text-[#0F172A]">{n}</span>
      </label>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="样本相关系数 ρ̂" value={stats.corr === null ? "—" : fmtNum(stats.corr, 3)} tone={mode === "independent" ? "blue" : "green"} />
        <StatCard label="样本协方差" value={stats.cov === null ? "—" : fmtNum(stats.cov, 2)} tone="slate" />
        <StatCard label="设备 A 平均产量" value={`${fmtNum(stats.meanX, 1)} 件`} tone="blue" />
        <StatCard label="设备 B 平均产量" value={`${fmtNum(stats.meanY, 1)} 件`} tone="blue" />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-2">
        <p className="mb-1 px-2 text-sm font-semibold text-[#0F172A]">
          {mode === "independent" ? "独立情形散点图" : "共因相关散点图"}（X=设备 A，Y=设备 B）
        </p>
        <JointScatter
          points={points}
          xLabel="设备 A 产量"
          yLabel="设备 B 产量"
          xUnit="件"
          yUnit="件"
          showMeans
          meanX={stats.meanX}
          meanY={stats.meanY}
          color={mode === "independent" ? "#2563EB" : "#16A34A"}
          ariaLabel="两台设备产量散点图"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3" style={{ height: 240 }}>
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">设备 A 产量分布（边缘）</p>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={histX}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} label={{ value: "产量（件）", position: "insideBottom", offset: -2, fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} label={{ value: "频数", angle: -90, position: "insideLeft", fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#2563EB" name="频数" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3" style={{ height: 240 }}>
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">设备 B 产量分布（边缘）</p>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={histY}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} label={{ value: "产量（件）", position: "insideBottom", offset: -2, fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} label={{ value: "频数", angle: -90, position: "insideLeft", fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#0EA5E9" name="频数" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <Notice tone="orange">
        重要提醒：相关系数接近 0（不相关）并不自动等于独立。独立要求联合密度等于边缘密度乘积
        f(x,y)=f<sub>X</sub>(x)f<sub>Y</sub>(y)。联合正态时，“ρ=0”才等价于独立；一般分布下可能存在非线性依赖却协方差为 0。
        当前样本相关系数 ρ̂ = {stats.corr === null ? "—" : fmtNum(stats.corr, 3)}。
      </Notice>
      <Notice tone="blue">
        {mode === "independent"
          ? "独立运行：两台设备产量按 ρ=0 的联合正态生成，散点呈圆形云团，样本相关应接近 0。"
          : "共因影响：同一环境因子同时推动两台设备，散点呈斜向云团，样本相关接近设定的 ρ。"}
      </Notice>
    </div>
  );
}
