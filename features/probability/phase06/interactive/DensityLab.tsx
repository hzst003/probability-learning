"use client";

import { useMemo, useState } from "react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { DensityChart } from "../charts/DensityChart";
import { areaBetween, clamp, fnum, makeDensity, totalArea, type DensitySpec } from "../utils/continuous";

type Kind = DensitySpec["kind"];

const KINDS: { kind: Kind; label: string }[] = [
  { kind: "uniform", label: "均匀分布" },
  { kind: "bell", label: "正态形状（预告）" },
  { kind: "exponential", label: "指数分布" },
];

const WINDOW = 0.01;

/** 第 32 课：密度曲线实验室——三种预设密度曲线，实时显示 f(x)、总面积和最大密度 */
export function DensityLab() {
  const [kind, setKind] = useState<Kind>("bell");
  const [ua, setUa] = useState(0);
  const [ub, setUb] = useState(10);
  const [mu, setMu] = useState(500);
  const [sigma, setSigma] = useState(0.5);
  const [lambda, setLambda] = useState(0.5);
  const [pos, setPos] = useState(0.5);

  const spec: DensitySpec = useMemo(() => {
    if (kind === "uniform") {
      return { kind, a: ua, b: ub };
    }
    if (kind === "bell") {
      return { kind, mu, sigma };
    }
    return { kind, lambda };
  }, [kind, ua, ub, mu, sigma, lambda]);

  const model = useMemo(() => makeDensity(spec), [spec]);
  const area = useMemo(() => totalArea(model), [model]);

  // 观察位置 x：用图形窗口内的相对位置 pos（0~1）表示，切换分布后依然落在图形窗口内
  const [v0, v1] = model.view;
  const xPicked = v0 + clamp(pos, 0, 1) * (v1 - v0);
  const fx = model.pdf(xPicked);
  const smallArea = areaBetween(model, xPicked - WINDOW / 2, xPicked + WINDOW / 2);
  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="选择预设密度曲线">
          {KINDS.map((item) => (
            <Chip key={item.kind} active={kind === item.kind} onClick={() => setKind(item.kind)}>
              {item.label}
            </Chip>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {kind === "uniform" ? (
            <>
              <SliderField
                label="下界 a"
                value={ua}
                min={0}
                max={9.5}
                step={0.5}
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setUa(v);
                  if (ub < v + 0.5) {
                    setUb(v + 0.5);
                  }
                }}
              />
              <SliderField
                label="上界 b"
                value={ub}
                min={0.5}
                max={10}
                step={0.5}
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setUb(v);
                  if (ua > v - 0.5) {
                    setUa(Math.max(0, v - 0.5));
                  }
                }}
                hint="区间越窄，密度越高：f(x)=1/(b−a)。把 b−a 调到 0.5，密度就是 2。"
              />
            </>
          ) : null}
          {kind === "bell" ? (
            <>
              <SliderField label="中心 μ（克）" value={mu} min={499} max={501} step={0.1} format={(v) => v.toFixed(1)} onChange={setMu} />
              <SliderField
                label="分散程度 σ（克）"
                value={sigma}
                min={0.1}
                max={1.5}
                step={0.05}
                format={(v) => v.toFixed(2)}
                onChange={setSigma}
                hint="σ 越小，产品越集中，曲线越高越窄。"
              />
            </>
          ) : null}
          {kind === "exponential" ? (
            <SliderField
              label="故障发生率 λ（次/小时）"
              value={lambda}
              min={0.1}
              max={5}
              step={0.1}
              format={(v) => v.toFixed(1)}
              onChange={setLambda}
              hint="λ 越大，曲线起点越高、衰减越快。"
            />
          ) : null}
          <SliderField
            label="观察位置 x（也可以直接把鼠标移到曲线上）"
            value={pos}
            min={0}
            max={1}
            step={0.005}
            format={() => fnum(xPicked, 3)}
            onChange={setPos}
          />
        </div>
      </div>

      <DensityChart
        model={model}
        range={[xPicked - WINDOW / 2, xPicked + WINDOW / 2]}
        shadeColor="#F59E0B"
        point={{ x: xPicked, y: fx }}
        step={0.01}
        xLabel={kind === "bell" ? "重量 x（克）" : kind === "exponential" ? "等待时间 x（小时）" : "x"}
        yLabel="密度 f(x)"
        ariaLabel={`${model.name} 的密度曲线`}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="当前位置 x" value={fnum(xPicked, 3)} tone="blue" />
        <StatCard label="该位置的密度 f(x)" value={fnum(fx, 4)} tone="blue" hint="不是概率" />
        <StatCard label="整条曲线下的面积" value={fnum(area, 6)} tone={Math.abs(area - 1) < 1e-4 ? "green" : "red"} hint="数值积分（Simpson 法）" />
        <StatCard label="密度最大值" value={fnum(model.peak, 4)} tone={model.peak > 1 ? "orange" : "slate"} />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Notice tone="blue">
          <RichText
            text={`在 $x=${fnum(xPicked, 3)}$ 附近取一个宽 ${WINDOW} 的小窗口（图中橙色细条），窗口里的面积 = 概率 ≈ ${fnum(smallArea, 6)}。它约等于 $f(x)\\times${WINDOW}=${fnum(fx * WINDOW, 6)}$。`}
          />
        </Notice>
        {model.peak > 1 ? (
          <Notice tone="orange">
            现在最大密度是 {fnum(model.peak, 3)}，大于 1。这没有问题：密度是“每单位长度的概率”，只要曲线下总面积等于 1 就合法。
          </Notice>
        ) : (
          <Notice tone="green">
            最大密度 {fnum(model.peak, 3)} 小于 1。把参数调到让曲线变窄（σ 变小、区间变短），看看密度能不能超过 1。
          </Notice>
        )}
      </div>
    </div>
  );
}
