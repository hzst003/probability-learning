"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RotateCcw } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { LabeledNum, NumInput } from "../../phase17/components/NumInput";
import { AXIS_TICK, ChartBox, ErrorList, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../components/LabKit";
import {
  DEFAULT_CHANGE_PROBS,
  MACHINE_STATES,
  MACHINE_STATE_COLORS,
  MACHINE_STATE_LABELS,
  completeRows,
  machineStats,
  nextStateProbs,
  pathSegments,
  simulateMachine,
  stepCount,
  validateMachineParams,
  type ChangeRule,
  type MachineParams,
  type MachineState,
  type PathPoint,
} from "../utils/stochastic-process";

const INTERVALS = [0.25, 0.5, 1, 2];

/** 状态时间轴 + 阶梯图（SVG），横轴为小时，纵轴为状态编号 */
function StateTimeline({ path, hours, interval }: { path: PathPoint[]; hours: number; interval: number }) {
  const W = 720;
  const H = 230;
  const left = 92;
  const right = 12;
  const top = 34;
  const bottom = 30;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const xMax = hours + interval;
  const x = (t: number) => left + (Math.min(t, xMax) / xMax) * plotW;
  const y = (s: number) => top + ((3 - s) / 3) * plotH;
  const segs = pathSegments(path, interval);
  const ticks = Array.from({ length: 7 }, (_, i) => Math.round(((hours * i) / 6) * 100) / 100);
  let d = "";
  segs.forEach((g, i) => {
    d += `${i === 0 ? "M" : "L"}${x(g.start).toFixed(2)},${y(g.state).toFixed(2)} L${x(g.end).toFixed(2)},${y(g.state).toFixed(2)} `;
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="机器状态随时间变化的时间轴与阶梯图">
      {segs.map((g, i) => (
        <rect key={`band-${i}`} x={x(g.start)} y={8} width={Math.max(0.5, x(g.end) - x(g.start))} height={16} fill={MACHINE_STATE_COLORS[g.state]} />
      ))}
      <text x={left - 8} y={20} textAnchor="end" fontSize={11} fill="#64748B">
        时间轴
      </text>
      {MACHINE_STATES.map((s) => (
        <g key={s}>
          <line x1={left} x2={W - right} y1={y(s)} y2={y(s)} stroke="#E2E8F0" strokeDasharray="3 3" />
          <text x={left - 8} y={y(s) + 4} textAnchor="end" fontSize={11} fill={MACHINE_STATE_COLORS[s]}>
            {s} {MACHINE_STATE_LABELS[s]}
          </text>
        </g>
      ))}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={top + plotH} y2={top + plotH + 4} stroke="#94A3B8" />
          <text x={x(t)} y={top + plotH + 16} textAnchor="middle" fontSize={11} fill="#64748B">
            {t}
          </text>
        </g>
      ))}
      <text x={W - right} y={H - 2} textAnchor="end" fontSize={11} fill="#64748B">
        时间 t（小时）
      </text>
      <path d={d} fill="none" stroke="#0F172A" strokeWidth={1.6} />
      {path.length > 0 ? (
        <circle cx={x(path[path.length - 1].time)} cy={y(path[path.length - 1].state)} r={5} fill={MACHINE_STATE_COLORS[path[path.length - 1].state]} stroke="white" strokeWidth={2} />
      ) : null}
    </svg>
  );
}

/** 第 91 课：机器运行状态模拟器 */
export function MachineStateLab() {
  const [hours, setHours] = useState(24);
  const [interval, setCheckInterval] = useState(0.5);
  const [initial, setInitial] = useState<MachineState>(0);
  const [rule, setRule] = useState<ChangeRule>("memoryless");
  const [aging, setAging] = useState(0.05);
  const [change, setChange] = useState<number[][]>(() => DEFAULT_CHANGE_PROBS.map((r) => r.slice()));
  const [seed, setSeed] = useState(20260917);
  const [speed, setSpeed] = useState(1);

  const params: MachineParams = { hours, interval, initial, change, rule, agingPerHour: aging };
  const errors = validateMachineParams(params);
  const valid = errors.length === 0;
  const { matrix } = completeRows(change);
  const n = valid ? stepCount(hours, interval) : 1;

  const fullPath = useMemo(
    () => (valid ? simulateMachine({ hours, interval, initial, change, rule, agingPerHour: aging }, createRng(seed)) : []),
    [valid, hours, interval, initial, change, rule, aging, seed],
  );
  const play = usePlayback(n, SPEEDS[speed].seconds);
  const shownSteps = Math.floor(play.position);
  const path = fullPath.slice(0, shownSteps + 1);
  const stats = machineStats(path);
  const current = path[path.length - 1];

  let normalHours = 0;
  for (let i = path.length - 1; i > 0 && path[i].state === 0 && path[i - 1].state === 0; i -= 1) normalHours += interval;
  const nextProbs = current ? nextStateProbs(matrix, current.state, rule, normalHours, aging) : [];

  const changes = path
    .map((pt, i) => (i > 0 && pt.state !== path[i - 1].state ? { time: pt.time, from: path[i - 1].state, to: pt.state } : null))
    .filter((v): v is { time: number; from: MachineState; to: MachineState } => v !== null);

  const freqData = MACHINE_STATES.map((s) => ({ name: MACHINE_STATE_LABELS[s], state: s, freq: stats.frequencies[s], count: stats.counts[s] }));

  const setCell = (i: number, j: number, v: number) => setChange((prev) => prev.map((row, r) => (r === i ? row.map((c, k) => (k === j ? v : c)) : row)));

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <PlaybackBar
          running={play.running}
          finished={play.finished}
          onStart={() => {
            if (play.finished) setSeed(randomSeed());
            play.start();
          }}
          onPause={play.pause}
          onRestart={() => {
            setSeed(randomSeed());
            play.restart();
          }}
          speed={speed}
          onSpeed={setSpeed}
          extra={
            <ActionButton onClick={play.showAll}>直接显示完整结果</ActionButton>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* 左侧：参数 */}
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">机器状态参数</p>
          <LabeledNum label="模拟时长" unit="小时" value={hours} onCommit={setHours} step={1} min={1} max={720} />
          <div>
            <p className="text-xs text-[#64748B]">每次状态检查间隔（小时）</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {INTERVALS.map((v) => (
                <Chip key={v} active={interval === v} onClick={() => setCheckInterval(v)}>
                  {v}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">初始状态 X₀</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {MACHINE_STATES.map((s) => (
                <Chip key={s} active={initial === s} onClick={() => setInitial(s)}>
                  {s} {MACHINE_STATE_LABELS[s]}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">状态变化规则</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Chip active={rule === "memoryless"} onClick={() => setRule("memoryless")}>
                只看当前状态
              </Chip>
              <Chip active={rule === "aging"} onClick={() => setRule("aging")}>
                机器会老化
              </Chip>
            </div>
            {rule === "aging" ? (
              <div className="mt-2">
                <LabeledNum label="老化系数：每连续正常运行 1 小时，故障概率放大" unit="比例" value={aging} onCommit={setAging} step={0.01} min={0} max={1} />
                <p className="mt-1 text-xs leading-5 text-[#9A3412]">
                  此时下一步概率还取决于“已经连续正常运行了多久”这段历史，所以它是随机过程，但不是以这 4 个状态为状态空间的马尔可夫链。
                </p>
              </div>
            ) : null}
          </div>

          <div>
            <p className="text-xs text-[#64748B]">每次检查时，从“行”状态变到“列”状态的概率（灰色格 = 保持不变 = 1 − 同行其余之和，自动计算）</p>
            <div className="mt-1 overflow-x-auto">
              <table className="w-full min-w-[240px] text-xs tabular-nums">
                <thead>
                  <tr className="text-[#64748B]">
                    <th className="px-1 py-1 text-left">从 \ 到</th>
                    {MACHINE_STATES.map((s) => (
                      <th key={s} className="px-1 py-1" style={{ color: MACHINE_STATE_COLORS[s] }}>
                        {s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MACHINE_STATES.map((i) => (
                    <tr key={i}>
                      <td className="px-1 py-1 font-medium" style={{ color: MACHINE_STATE_COLORS[i] }}>
                        {i} {MACHINE_STATE_LABELS[i]}
                      </td>
                      {MACHINE_STATES.map((j) => (
                        <td key={j} className="px-0.5 py-0.5">
                          {i === j ? (
                            <span className={`block rounded-md px-1 py-1 text-right ${matrix[i][i] >= 0 ? "bg-[#F1F5F9] text-[#334155]" : "bg-[#FEF2F2] text-[#B91C1C]"}`}>
                              {fmtNum(matrix[i][i], 2)}
                            </span>
                          ) : (
                            <NumInput label={`${MACHINE_STATE_LABELS[i]}到${MACHINE_STATE_LABELS[j]}的概率`} value={change[i][j]} onCommit={(v) => setCell(i, j, v)} step={0.01} min={0} max={1} className="text-xs" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <ActionButton
            onClick={() => {
              setChange(DEFAULT_CHANGE_PROBS.map((r) => r.slice()));
              setHours(24);
              setCheckInterval(0.5);
              setInitial(0);
              setRule("memoryless");
              setAging(0.05);
            }}
          >
            <RotateCcw className="h-4 w-4" />
            恢复默认参数
          </ActionButton>
        </div>

        {/* 右侧：状态变化图 */}
        <div className="min-w-0 space-y-3">
          <ErrorList errors={errors} />
          {valid && current ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                <div className="col-span-2 rounded-xl border p-3 sm:col-span-1" style={{ borderColor: MACHINE_STATE_COLORS[current.state], background: `${MACHINE_STATE_COLORS[current.state]}14` }}>
                  <p className="text-xs text-[#64748B]">当前状态（t = {fmtNum(current.time, 2)} 小时）</p>
                  <p className="mt-1 text-lg font-bold" style={{ color: MACHINE_STATE_COLORS[current.state] }}>
                    {current.state} {MACHINE_STATE_LABELS[current.state]}
                  </p>
                </div>
                <StatCard label="已检查次数" value={`${stats.observations} / ${n + 1}`} />
                <StatCard label="状态变化次数" value={stats.changes} tone="blue" />
                <StatCard label="正常运行比例" value={fmtPercent(stats.normalRatio)} tone="green" hint={`${stats.counts[0]} / ${stats.observations} 次检查`} />
                <StatCard label="故障发生次数" value={stats.failures} tone="orange" hint="正常/维修 → 故障" />
                <StatCard label="进入严重故障" value={stats.severe} tone="red" />
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                <p className="text-sm font-semibold text-[#0F172A]">状态变化时间轴：一条样本路径 X(t)</p>
                <StateTimeline path={path} hours={hours} interval={interval} />
                <p className="text-xs leading-6 text-[#64748B]">
                  上方色带：每段颜色表示该时间段机器所处的状态（绿 正常、橙 轻微故障、红 严重故障、蓝 维修中）；下方阶梯线：第 k 次检查（t = k × {interval} 小时）观察到的状态 X(t)。图形与右侧统计都由同一条模拟路径计算。
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                <ChartBox title="各状态出现的频率（按检查次数统计）" note="频率 = 该状态出现的检查次数 ÷ 总检查次数，四个频率之和为 1。">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={freqData} margin={{ top: 18, right: 8, left: -10, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={AXIS_TICK} />
                      <YAxis tick={AXIS_TICK} domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
                      <Tooltip formatter={(v) => fmtPercent(Number(v))} />
                      <Bar dataKey="freq" name="频率" isAnimationActive={false}>
                        {freqData.map((d) => (
                          <Cell key={d.state} fill={MACHINE_STATE_COLORS[d.state]} />
                        ))}
                        <LabelList dataKey="count" position="top" fontSize={11} fill="#334155" formatter={(v) => `${v} 次`} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartBox>

                <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
                  <p className="text-sm font-semibold text-[#0F172A]">下一次检查（{interval} 小时后）可能处于什么状态？</p>
                  <ul className="space-y-1.5">
                    {MACHINE_STATES.map((s) => (
                      <li key={s} className="flex items-center gap-2 text-sm">
                        <span className="w-24 shrink-0" style={{ color: MACHINE_STATE_COLORS[s] }}>
                          {s} {MACHINE_STATE_LABELS[s]}
                        </span>
                        <span className="h-3 flex-1 overflow-hidden rounded-full bg-[#F1F5F9]">
                          <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, nextProbs[s] ?? 0)) * 100}%`, background: MACHINE_STATE_COLORS[s] }} />
                        </span>
                        <span className="w-14 text-right tabular-nums">{fmtPercent(nextProbs[s] ?? 0)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs leading-6 text-[#64748B]">
                    {rule === "memoryless"
                      ? `规则“只看当前状态”：直接读取变化概率表中“${MACHINE_STATE_LABELS[current.state]}”这一行。`
                      : current.state === 0
                        ? `规则“机器会老化”：已连续正常运行 ${fmtNum(normalHours, 2)} 小时，离开正常状态的概率被放大为原来的 ${fmtNum(1 + aging * normalHours, 2)} 倍（总和超过 1 时按比例截断）。`
                        : "规则“机器会老化”：非正常状态时，仍按变化概率表计算。"}
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A]">最近的状态变化</p>
                  {changes.length === 0 ? (
                    <p className="text-xs text-[#64748B]">目前还没有状态变化。</p>
                  ) : (
                    <ul className="max-h-28 space-y-0.5 overflow-y-auto text-xs tabular-nums text-[#334155]">
                      {changes
                        .slice(-8)
                        .reverse()
                        .map((c) => (
                          <li key={c.time}>
                            t = {fmtNum(c.time, 2)} 小时：
                            <span style={{ color: MACHINE_STATE_COLORS[c.from] }}>{MACHINE_STATE_LABELS[c.from]}</span> →{" "}
                            <span style={{ color: MACHINE_STATE_COLORS[c.to] }}>{MACHINE_STATE_LABELS[c.to]}</span>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
                <p className="mb-1 text-sm font-semibold text-[#0F172A]">观察到的状态变化次数（行：变化前，列：变化后）</p>
                <table className="w-full min-w-[420px] text-xs tabular-nums">
                  <thead className="bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-2 py-1 text-left">从 \ 到</th>
                      {MACHINE_STATES.map((s) => (
                        <th key={s} className="px-2 py-1 text-right">
                          {MACHINE_STATE_LABELS[s]}
                        </th>
                      ))}
                      <th className="px-2 py-1 text-right">合计</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MACHINE_STATES.map((i) => {
                      const rowTotal = stats.transitions[i].reduce((a, b) => a + b, 0);
                      return (
                        <tr key={i} className="border-t border-[#F1F5F9]">
                          <td className="px-2 py-1" style={{ color: MACHINE_STATE_COLORS[i] }}>
                            {MACHINE_STATE_LABELS[i]}
                          </td>
                          {MACHINE_STATES.map((j) => (
                            <td key={j} className="px-2 py-1 text-right">
                              {stats.transitions[i][j]}
                              {rowTotal > 0 ? <span className="text-[#94A3B8]">（{fmtPercent(stats.transitions[i][j] / rowTotal, 0)}）</span> : null}
                            </td>
                          ))}
                          <td className="px-2 py-1 text-right font-semibold">{rowTotal}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mt-1 text-xs leading-6 text-[#64748B]">
                  括号内是“观察到的变化比例”。检查次数越多，它越接近你在左侧设定的变化概率（老化规则下，正常行会比设定值更容易出故障）。
                </p>
              </div>
              {stats.observations < 10 ? <Notice tone="orange">检查次数还很少，频率波动会很大；让模拟多运行一会儿再下结论。</Notice> : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
