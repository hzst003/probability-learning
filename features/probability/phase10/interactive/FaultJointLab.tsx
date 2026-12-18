"use client";

import { useMemo, useState } from "react";
import { Play, RotateCcw, Scale } from "lucide-react";
import { NumberField } from "../../phase07/components/NumberField";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { randomSeed } from "../../phase08/utils/stats";
import { CompareBars } from "../charts/CompareBars";
import { type CellRef, JointHeatmap } from "../charts/JointHeatmap";
import {
  FAULT_MEANINGS,
  FAULT_TABLE,
  calculateJointProbability,
  fmtP,
  fmtPct,
  flattenTable,
  rebalanceJoint,
  simulateJoint,
  tableFromFlat,
  tableTotal,
  validateJointDistribution,
} from "../utils/joint";

const DAY_OPTIONS = [100, 1000, 10000] as const;
const CASE_NAMES = ["都正常", "只有 B 故障", "只有 A 故障", "都故障"];
const CASE_SHORT = ["(0,0) 都正常", "(0,1) 只B故障", "(1,0) 只A故障", "(1,1) 都故障"];
const DEFAULT_PROBS = flattenTable(FAULT_TABLE);

/** 第 52 课：设备故障联合概率模拟器 */
export function FaultJointLab() {
  const [probs, setProbs] = useState<number[]>(DEFAULT_PROBS);
  const [last, setLast] = useState(0);
  const [autoBalance, setAutoBalance] = useState(false);
  const [selected, setSelected] = useState<CellRef | null>({ i: 1, j: 1 });
  const [sim, setSim] = useState<{ days: number; seed: number } | null>(null);

  const table = useMemo(() => tableFromFlat(FAULT_TABLE.xs, FAULT_TABLE.ys, probs), [probs]);
  const validation = useMemo(() => validateJointDistribution(table), [table]);
  const result = useMemo(() => (sim && validation.ok ? simulateJoint(table, sim.days, sim.seed) : null), [sim, validation.ok, table]);

  function edit(index: number, value: number) {
    setLast(index);
    setProbs((prev) => {
      if (autoBalance) {
        return rebalanceJoint(prev, index, value);
      }
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function balanceOthers() {
    setProbs((prev) => rebalanceJoint(prev, last, prev[last]));
  }

  const freq = result ? result.frequencies.flat() : null;
  const counts = result ? result.counts.flat() : null;
  const sel = selected ? { x: table.xs[selected.i], y: table.ys[selected.j], p: calculateJointProbability(table, table.xs[selected.i], table.ys[selected.j]) } : null;
  const total = tableTotal(table);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">修改四种情况的概率（每个必须在 0 到 1 之间，四个加起来必须等于 1）</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {probs.map((p, index) => {
            const x = table.xs[Math.floor(index / 2)];
            const y = table.ys[index % 2];
            return (
              <div key={index} className={`space-y-2 rounded-lg border p-3 ${last === index ? "border-[#2563EB] bg-[#EFF6FF]" : "border-[#E2E8F0]"}`}>
                <p className="text-sm font-semibold text-[#1D4ED8]">
                  P(X={x}, Y={y})：{CASE_NAMES[index]}
                </p>
                <NumberField label="概率" value={p} min={0} max={1} onCommit={(v) => edit(index, v)} rangeMessage="概率必须在 0 到 1 之间" />
                <SliderField label="拖动调整" value={Math.min(1, Math.max(0, p))} min={0} max={1} step={0.01} format={fmtP} onChange={(v) => edit(index, v)} />
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip active={autoBalance} onClick={() => setAutoBalance((v) => !v)}>
            修改一个概率时，自动按比例调整其余三个
          </Chip>
          <ActionButton onClick={balanceOthers}>
            <Scale className="h-4 w-4" />
            现在就调整其余概率，使总和为 1
          </ActionButton>
          <ActionButton
            onClick={() => {
              setProbs(DEFAULT_PROBS);
              setSim(null);
            }}
          >
            <RotateCcw className="h-4 w-4" />
            恢复示例概率
          </ActionButton>
        </div>
        <p className="text-xs leading-6 text-[#64748B]">“其余概率”指除了你最后修改的那个（蓝色边框）以外的三个，它们按原来的比例缩放。</p>
        {validation.ok ? (
          <Notice tone="green">校验通过：四个概率之和 = {sumText(probs)} = 1，每个概率都在 0 到 1 之间。</Notice>
        ) : (
          <div className="space-y-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm leading-7 text-[#991B1B]" role="alert">
            <p className="font-semibold">当前数据不是合法的联合分布：</p>
            <ul className="list-disc pl-5">
              {validation.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
            <p>点击“现在就调整其余概率”可以自动修正，修正前不能做随机模拟。</p>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="两台设备同时正常 P(X=0,Y=0)" value={fmtP(probs[0])} tone="blue" hint={fmtPct(probs[0])} />
        <StatCard label="只有 A 故障 P(X=1,Y=0)" value={fmtP(probs[2])} tone="blue" hint={fmtPct(probs[2])} />
        <StatCard label="只有 B 故障 P(X=0,Y=1)" value={fmtP(probs[1])} tone="blue" hint={fmtPct(probs[1])} />
        <StatCard label="两台设备同时故障 P(X=1,Y=1)" value={fmtP(probs[3])} tone="orange" hint={fmtPct(probs[3])} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 1：联合概率热力图（点击单元格）</h4>
          <JointHeatmap
            table={table}
            formatX={(v) => `X=${v}（A ${v === 0 ? "正常" : "故障"}）`}
            formatY={(v) => `Y=${v}（B ${v === 0 ? "正常" : "故障"}）`}
            selected={selected}
            onSelect={setSelected}
            ariaLabel="设备故障联合概率热力图"
          />
          {sel && selected ? (
            <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-sm leading-7 text-[#1E3A8A]">
              <p>
                X 的取值：{sel.x}（设备 A {sel.x === 0 ? "正常" : "故障"}）；Y 的取值：{sel.y}（设备 B {sel.y === 0 ? "正常" : "故障"}）
              </p>
              <p>事件含义：{FAULT_MEANINGS[selected.i][selected.j]}</p>
              <p>
                对应概率：P(X={sel.x}, Y={sel.y}) = {fmtP(sel.p)}（{fmtPct(sel.p)}）
              </p>
              <p>
                占全部情况的比例：{fmtP(sel.p)} ÷ {fmtP(total)} ={" "}
                {total > 0 ? fmtPct(sel.p / total) : "—（总概率为 0）"}
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">随机模拟：模拟若干天的设备状态</h4>
          <div className="flex flex-wrap items-center gap-2">
            {DAY_OPTIONS.map((d) => (
              <ActionButton key={d} variant={sim?.days === d ? "primary" : "ghost"} disabled={!validation.ok} onClick={() => setSim({ days: d, seed: randomSeed() })}>
                <Play className="h-4 w-4" />
                模拟 {d} 天
              </ActionButton>
            ))}
          </div>
          {!validation.ok ? <Notice tone="red">概率不合法，无法模拟。请先让四个概率之和等于 1。</Notice> : null}
          {result && counts && freq ? (
            <div className="space-y-2">
              <p className="text-sm text-[#475569]">
                共模拟 <strong>{result.days}</strong> 天。样本越多，实际频率越接近理论概率（大数定律）。
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead>
                    <tr className="bg-[#EFF6FF] text-[#1D4ED8]">
                      <th className="px-2 py-1.5">情况</th>
                      <th className="px-2 py-1.5">出现天数</th>
                      <th className="px-2 py-1.5">实际频率</th>
                      <th className="px-2 py-1.5">理论概率</th>
                      <th className="px-2 py-1.5">差距</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CASE_NAMES.map((name, k) => (
                      <tr key={name} className={k % 2 ? "bg-[#F8FAFC]" : ""}>
                        <td className="px-2 py-1.5">{name}</td>
                        <td className="px-2 py-1.5 tabular-nums">{counts[k]}</td>
                        <td className="px-2 py-1.5 tabular-nums">{fmtP(freq[k])}</td>
                        <td className="px-2 py-1.5 tabular-nums">{fmtP(probs[k])}</td>
                        <td className="px-2 py-1.5 tabular-nums">{fmtP(Math.abs(freq[k] - probs[k]))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : validation.ok ? (
            <p className="text-sm text-[#64748B]">点击上面的按钮开始模拟。</p>
          ) : null}
        </div>
      </div>

      {result && counts && freq ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <h4 className="text-sm font-semibold text-[#0F172A]">图 2：模拟结果柱状图（出现的天数）</h4>
            <CompareBars
              data={CASE_SHORT.map((name, k) => ({ name, a: counts[k] }))}
              aName="出现天数"
              kind="count"
              xTitle="(X, Y) 情况"
              yTitle="天数"
              ariaLabel="四种情况模拟出现天数柱状图"
            />
          </div>
          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <h4 className="text-sm font-semibold text-[#0F172A]">图 3：理论概率与实际频率对比</h4>
            <CompareBars
              data={CASE_SHORT.map((name, k) => ({ name, a: probs[k], b: freq[k] }))}
              aName="理论概率"
              bName="实际频率"
              xTitle="(X, Y) 情况"
              ariaLabel="理论概率与模拟频率对比柱状图"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 2：理论联合概率（模拟后这里会出现“实际频率”对比）</h4>
          <CompareBars
            data={CASE_SHORT.map((name, k) => ({ name, a: Number.isFinite(probs[k]) ? Math.min(1, Math.max(0, probs[k])) : 0 }))}
            aName="理论概率"
            xTitle="(X, Y) 情况"
            ariaLabel="理论联合概率柱状图"
          />
        </div>
      )}
    </div>
  );
}

function sumText(probs: number[]): string {
  return probs.map(fmtP).join(" + ");
}
