"use client";

import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RotateCcw, Scale } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { LabeledNum, NumInput } from "../../phase17/components/NumInput";
import { KindBadge } from "../../phase16/components/LabParts";
import { AXIS_TICK, ChartBox, ErrorList, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../components/LabKit";
import {
  DEFAULT_P,
  PAGE_COLORS,
  PAGE_LABELS,
  PAGE_SHORT,
  checkStochastic,
  distributionSequence,
  frequencySE,
  normalizeRows,
  simulateUsers,
  stationaryDistribution,
} from "../utils/markov-chain";

const NODE_POS = [
  { x: 110, y: 90 },
  { x: 410, y: 90 },
  { x: 260, y: 300 },
];
const R = 40;

const INITIALS: { label: string; pi: number[] }[] = [
  { label: "全部在首页", pi: [1, 0, 0] },
  { label: "全部在商品页", pi: [0, 1, 0] },
  { label: "全部在购物车", pi: [0, 0, 1] },
  { label: "三页均匀", pi: [1 / 3, 1 / 3, 1 / 3] },
];

/** 三个页面的状态转移图：箭头上标注转移概率 */
function StateDiagram({ P, selected, onSelect, counts }: { P: number[][]; selected: number | null; onSelect: (i: number | null) => void; counts?: number[] }) {
  const edges: { i: number; j: number }[] = [];
  P.forEach((row, i) => row.forEach((v, j) => v > 0 && edges.push({ i, j })));
  const center = { x: 260, y: 160 };
  return (
    <svg viewBox="0 0 520 380" className="h-auto w-full" role="img" aria-label="网页状态转移图">
      <defs>
        {PAGE_COLORS.map((c, i) => (
          <marker key={c} id={`mk-arrow-${i}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill={c} />
          </marker>
        ))}
      </defs>
      {edges.map(({ i, j }) => {
        const faded = selected !== null && selected !== i;
        const color = PAGE_COLORS[i];
        const p = P[i][j];
        if (i === j) {
          const n = NODE_POS[i];
          const dx = n.x - center.x;
          const dy = n.y - center.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const cx = n.x + ux * (R + 22);
          const cy = n.y + uy * (R + 22);
          return (
            <g key={`${i}-${j}`} opacity={faded ? 0.15 : 1}>
              <circle cx={cx} cy={cy} r={22} fill="none" stroke={color} strokeWidth={1.5 + p * 4} />
              <text x={n.x + ux * (R + 56)} y={n.y + uy * (R + 56) + 4} textAnchor="middle" fontSize={13} fontWeight={600} fill={color}>
                {fmtNum(p, 2)}
              </text>
            </g>
          );
        }
        const a = NODE_POS[i];
        const b = NODE_POS[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        const nx = -dy / len;
        const ny = dx / len;
        const bend = 34;
        const mx = (a.x + b.x) / 2 + nx * bend;
        const my = (a.y + b.y) / 2 + ny * bend;
        const sx = a.x + (dx / len) * R + nx * 10;
        const sy = a.y + (dy / len) * R + ny * 10;
        const ex = b.x - (dx / len) * (R + 2) + nx * 10;
        const ey = b.y - (dy / len) * (R + 2) + ny * 10;
        return (
          <g key={`${i}-${j}`} opacity={faded ? 0.15 : 1}>
            <path d={`M${sx.toFixed(2)},${sy.toFixed(2)} Q${mx.toFixed(2)},${my.toFixed(2)} ${ex.toFixed(2)},${ey.toFixed(2)}`} fill="none" stroke={color} strokeWidth={1.5 + p * 4} markerEnd={`url(#mk-arrow-${i})`} />
            <rect x={mx - 20} y={my - 11} width={40} height={20} rx={6} fill="white" stroke={color} strokeWidth={1} />
            <text x={mx} y={my + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={color}>
              {fmtNum(p, 2)}
            </text>
          </g>
        );
      })}
      {NODE_POS.map((n, i) => (
        <g key={i} onClick={() => onSelect(selected === i ? null : i)} style={{ cursor: "pointer" }} role="button" aria-label={`查看${PAGE_LABELS[i]}的转移概率`}>
          <circle cx={n.x} cy={n.y} r={R} fill={selected === i ? PAGE_COLORS[i] : "white"} stroke={PAGE_COLORS[i]} strokeWidth={3} />
          <text x={n.x} y={n.y - 2} textAnchor="middle" fontSize={15} fontWeight={700} fill={selected === i ? "white" : PAGE_COLORS[i]}>
            {PAGE_LABELS[i]}
          </text>
          {counts ? (
            <text x={n.x} y={n.y + 17} textAnchor="middle" fontSize={12} fill={selected === i ? "white" : "#334155"}>
              {counts[i]} 人
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}

/** 一次矩阵乘法的完整展开：π_{k+1}(j) = Σ_i π_k(i) P_ij */
function multiplicationTex(prev: number[], P: number[][], next: number[], k: number): string {
  const lines = next.map((v, j) => {
    const terms = prev.map((p, i) => `${fmtNum(p, 4)}\\times${fmtNum(P[i][j], 2)}`).join("+");
    return `\\pi_{${k + 1}}(\\text{${PAGE_SHORT[j]}})&=${terms}=${fmtNum(v, 4)}`;
  });
  return `\\begin{aligned}${lines.join("\\\\")}\\end{aligned}`;
}

const vecTex = (v: number[], d = 4) => `[${v.map((x) => fmtNum(x, d)).join(",\\ ")}]`;

/** 第 92 课：马尔可夫链页面跳转实验室 */
export function MarkovChainLab() {
  const [P, setP] = useState<number[][]>(() => DEFAULT_P.map((r) => r.slice()));
  const [selected, setSelected] = useState<number | null>(0);
  const [initIdx, setInitIdx] = useState(0);
  const [users, setUsers] = useState(1000);
  const [steps, setSteps] = useState(10);
  const [seed, setSeed] = useState(92);
  const [speed, setSpeed] = useState(1);

  const pi0 = INITIALS[initIdx].pi;
  const check = checkStochastic(P);
  const paramErrors: string[] = [];
  if (!Number.isInteger(users) || users < 10 || users > 20000) paramErrors.push("用户数量需为 10～20000 的整数");
  if (!Number.isInteger(steps) || steps < 1 || steps > 50) paramErrors.push("模拟步数需为 1～50 的整数");
  const valid = check.ok && paramErrors.length === 0;

  const theory = useMemo(() => (check.ok ? distributionSequence(pi0, P, Math.max(steps, 3)) : []), [check.ok, pi0, P, steps]);
  const stationary = useMemo(() => (check.ok ? stationaryDistribution(P) : null), [check.ok, P]);
  const sim = useMemo(() => (valid ? simulateUsers(P, pi0, users, steps, createRng(seed)) : null), [valid, P, pi0, users, steps, seed]);

  const play = usePlayback(steps, SPEEDS[speed].seconds * 0.6);
  const k = Math.floor(play.position);
  const countsNow = sim?.counts[Math.min(k, steps)];

  const chartData = theory.slice(0, steps + 1).map((row, step) => {
    const point: Record<string, number | null> = { step };
    row.forEach((v, j) => {
      point[`t${j}`] = v;
      point[`s${j}`] = sim && step <= k ? sim.counts[step][j] / users : null;
    });
    return point;
  });

  const setCell = (i: number, j: number, v: number) => setP((prev) => prev.map((row, r) => (r === i ? row.map((c, cIdx) => (cIdx === j ? v : c)) : row)));

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">页面转移图（点击页面节点，只看从该页面出发的箭头）</p>
          <StateDiagram P={P} selected={selected} onSelect={setSelected} counts={sim && check.ok ? countsNow : undefined} />
          {selected !== null ? (
            <p className="text-sm leading-7 text-[#334155]">
              用户当前在 <span style={{ color: PAGE_COLORS[selected] }} className="font-semibold">{PAGE_LABELS[selected]}</span>：
              {PAGE_LABELS.map((lab, j) => (
                <span key={lab}>
                  {j === selected ? "留在本页" : `进入${lab}`} {fmtPercent(P[selected][j], 0)}
                  {j < 2 ? "，" : "。"}
                </span>
              ))}
              （这就是矩阵 P 的第 {selected + 1} 行。）
            </p>
          ) : (
            <p className="text-xs text-[#64748B]">箭头粗细与概率成正比；节点内数字是当前模拟步各页面的用户数。</p>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">转移矩阵 P（行 = 当前页面，列 = 下一步页面）</p>
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-[#64748B]">
                <th className="px-1 py-1 text-left">当前 \ 下一步</th>
                {PAGE_SHORT.map((s, j) => (
                  <th key={s} className="px-1 py-1" style={{ color: PAGE_COLORS[j] }}>
                    {s}
                  </th>
                ))}
                <th className="px-1 py-1 text-right">行和</th>
              </tr>
            </thead>
            <tbody>
              {P.map((row, i) => (
                <tr key={i} className={selected === i ? "bg-[#EFF6FF]" : ""}>
                  <td className="px-1 py-1 font-medium" style={{ color: PAGE_COLORS[i] }}>
                    {PAGE_LABELS[i]}
                  </td>
                  {row.map((v, j) => (
                    <td key={j} className="px-0.5 py-0.5">
                      <NumInput label={`${PAGE_LABELS[i]}到${PAGE_LABELS[j]}`} value={v} onCommit={(x) => setCell(i, j, x)} step={0.05} min={0} max={1} className="text-xs" />
                    </td>
                  ))}
                  <td className={`px-1 py-1 text-right font-semibold ${check.rowOk[i] ? "text-[#166534]" : "text-[#B91C1C]"}`}>
                    {Number.isFinite(check.rowSums[i]) ? fmtNum(check.rowSums[i], 2) : "—"} {check.rowOk[i] ? "✓" : "✗"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              onClick={() =>
                setP((prev) =>
                  normalizeRows(prev).map((row) => {
                    const head = row.slice(0, -1).map((v) => Math.round(v * 10000) / 10000);
                    const last = Math.round((1 - head.reduce((s, v) => s + v, 0)) * 10000) / 10000;
                    return [...head, Math.max(0, last)];
                  }),
                )
              }
            >
              <Scale className="h-4 w-4" />
              按比例调整使每行和为 1
            </ActionButton>
            <ActionButton onClick={() => setP(DEFAULT_P.map((r) => r.slice()))}>
              <RotateCcw className="h-4 w-4" />
              恢复默认参数
            </ActionButton>
          </div>
          <ErrorList errors={check.errors} />
          <div>
            <p className="text-xs text-[#64748B]">初始概率向量 π₀</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {INITIALS.map((it, i) => (
                <Chip key={it.label} active={initIdx === i} onClick={() => setInitIdx(i)}>
                  {it.label}
                </Chip>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <LabeledNum label="用户数量" unit="人" value={users} onCommit={(v) => setUsers(Math.round(v))} step={100} min={10} max={20000} />
            <LabeledNum label="模拟步数" unit="步" value={steps} onCommit={(v) => setSteps(Math.round(v))} step={1} min={1} max={50} />
          </div>
          <ErrorList errors={paramErrors} />
        </div>
      </div>

      {check.ok ? (
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#0F172A]">矩阵计算：每一步都是“上一步的概率向量 × P”</p>
            <KindBadge kind="theory" />
          </div>
          <div className="overflow-x-auto text-sm">
            <BlockMath math={`\\pi_0=${vecTex(pi0)}`} />
          </div>
          {[0, 1, 2].map((s) => (
            <div key={s} className="overflow-x-auto rounded-lg bg-[#F8FAFC] px-2 text-sm">
              <p className="pt-2 text-xs font-semibold text-[#2563EB]">
                第 {s + 1} 次矩阵乘法：π{s + 1} = π{s} P
              </p>
              <BlockMath math={multiplicationTex(theory[s], P, theory[s + 1], s)} />
            </div>
          ))}
          <p className="text-xs leading-6 text-[#64748B]">
            含义：要在下一步到达某个页面，用户可以从任何一个页面出发；把“现在在页面 i 的概率 × 从 i 跳到该页面的概率”对所有 i 加起来（全概率公式）。每一步三个概率之和都等于 1。
          </p>
        </div>
      ) : null}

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
        />
      </div>

      {valid && sim && countsNow ? (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatCard label="当前步数" value={`${Math.min(k, steps)} / ${steps}`} />
            {PAGE_LABELS.map((lab, j) => (
              <StatCard key={lab} label={`${lab} 用户数`} value={countsNow[j]} hint={`频率 ${fmtPercent(countsNow[j] / users)}`} tone={j === 0 ? "blue" : j === 1 ? "green" : "orange"} />
            ))}
          </div>

          <ChartBox
            title="各页面的概率：理论值（实线）与模拟频率（虚线 + 圆点）"
            height={300}
            note={`横轴：跳转步数 n；纵轴：处在该页面的概率。理论值来自 πₙ = πₙ₋₁P，模拟频率 = 该步该页面的用户数 ÷ ${users}。`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="step" tick={AXIS_TICK} label={{ value: "步数 n", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                <YAxis tick={AXIS_TICK} domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
                <Tooltip formatter={(v) => (v === null ? "—" : fmtPercent(Number(v), 2))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {PAGE_LABELS.map((lab, j) => (
                  <Line key={`t${j}`} type="monotone" dataKey={`t${j}`} name={`${lab}（理论）`} stroke={PAGE_COLORS[j]} strokeWidth={2} dot={false} isAnimationActive={false} />
                ))}
                {PAGE_LABELS.map((lab, j) => (
                  <Line key={`s${j}`} type="monotone" dataKey={`s${j}`} name={`${lab}（模拟）`} stroke={PAGE_COLORS[j]} strokeDasharray="5 4" dot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </ChartBox>

          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">第 {Math.min(k, steps)} 步：理论概率与模拟频率对比</p>
              <KindBadge kind="theory" />
              <KindBadge kind="simulation" />
            </div>
            <table className="w-full min-w-[520px] text-xs tabular-nums">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-2 py-1 text-left">页面</th>
                  <th className="px-2 py-1 text-right">理论概率</th>
                  <th className="px-2 py-1 text-right">模拟人数</th>
                  <th className="px-2 py-1 text-right">模拟频率</th>
                  <th className="px-2 py-1 text-right">差值</th>
                  <th className="px-2 py-1 text-right">标准误 √(p(1−p)/N)</th>
                  <th className="px-2 py-1 text-right">差值 / 标准误</th>
                </tr>
              </thead>
              <tbody>
                {PAGE_LABELS.map((lab, j) => {
                  const p = theory[Math.min(k, steps)][j];
                  const f = countsNow[j] / users;
                  const se = frequencySE(p, users);
                  const z = se > 0 ? (f - p) / se : 0;
                  return (
                    <tr key={lab} className="border-t border-[#F1F5F9]">
                      <td className="px-2 py-1" style={{ color: PAGE_COLORS[j] }}>
                        {lab}
                      </td>
                      <td className="px-2 py-1 text-right">{fmtNum(p, 4)}</td>
                      <td className="px-2 py-1 text-right">{countsNow[j]}</td>
                      <td className="px-2 py-1 text-right">{fmtNum(f, 4)}</td>
                      <td className="px-2 py-1 text-right">{fmtNum(f - p, 4)}</td>
                      <td className="px-2 py-1 text-right">{fmtNum(se, 4)}</td>
                      <td className={`px-2 py-1 text-right ${Math.abs(z) > 3 ? "text-[#B91C1C]" : ""}`}>{fmtNum(z, 2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-1 text-xs leading-6 text-[#64748B]">
              模拟频率不会恰好等于理论概率：每个用户的跳转都是随机的。差值通常在 ±2 个标准误以内；用户数 N 增大 4 倍，标准误缩小一半。
            </p>
          </div>
        </>
      ) : null}

      {check.ok && stationary ? (
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#0F172A]">长期状态：平稳分布 πP = π</p>
            <KindBadge kind="theory" />
          </div>
          <Notice tone={stationary.unique && stationary.converges ? "green" : "orange"}>{stationary.message}</Notice>
          {stationary.pi ? (
            <>
              <div className="overflow-x-auto text-sm">
                <BlockMath math={`\\pi=${vecTex(stationary.pi)},\\qquad \\pi P=${vecTex(stationary.pi.map((_, j) => stationary.pi!.reduce((s, v, i) => s + v * P[i][j], 0)))}`} />
              </div>
              <p className="text-xs leading-6 text-[#64748B]">
                解法：把 πP = π 写成 3 个方程，再加上 π(A) + π(B) + π(C) = 1，用消元法求解。验证：π 乘以 P 之后不变。对照上图，第 {steps} 步理论值为 {vecTex(theory[steps]).replace(/\\ /g, " ")}。
              </p>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
