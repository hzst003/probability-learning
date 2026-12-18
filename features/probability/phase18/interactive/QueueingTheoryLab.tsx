"use client";

import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { LabeledNum } from "../../phase17/components/NumInput";
import { KindBadge } from "../../phase16/components/LabParts";
import { AXIS_TICK, COLORS, ChartBox, ErrorList, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../components/LabKit";
import { generateCustomers, mm1, mmc, runQueue, snapshotAt, summarize, toMinutes, validateRates, type Customer } from "../utils/queueing-theory";

const clockText = (hours: number) => {
  const totalMin = Math.max(0, Math.floor(hours * 60 + 1e-9));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h} 小时 ${String(m).padStart(2, "0")} 分`;
};

/** 银行大厅：排队区（橙）、服务窗口（蓝）、已完成（绿） */
function BankHall({ queue, serving, done, c }: { queue: Customer[]; serving: Customer[]; done: number; c: number }) {
  const W = 720;
  const H = 70 + c * 64;
  const maxIcons = 24;
  const winX = 470;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="银行排队动画">
      <text x={20} y={22} fontSize={12} fill="#9A3412" fontWeight={600}>
        排队区（{queue.length} 人）
      </text>
      <rect x={14} y={32} width={430} height={H - 46} rx={10} fill="#FFF7ED" stroke="#FED7AA" />
      {queue.slice(0, maxIcons).map((cu, i) => {
        const col = i % 8;
        const row = Math.floor(i / 8);
        return (
          <g key={cu.id}>
            <circle cx={420 - col * 50} cy={58 + row * 42} r={15} fill={COLORS.orange} />
            <text x={420 - col * 50} y={62 + row * 42} textAnchor="middle" fontSize={10} fill="white" fontWeight={700}>
              {cu.id}
            </text>
          </g>
        );
      })}
      {queue.length > maxIcons ? (
        <text x={30} y={H - 22} fontSize={12} fill="#9A3412">
          … 还有 {queue.length - maxIcons} 人
        </text>
      ) : null}
      {Array.from({ length: c }, (_, s) => {
        const cu = serving.find((x) => x.server === s);
        const y = 40 + s * 64;
        return (
          <g key={s}>
            <rect x={winX} y={y} width={130} height={50} rx={10} fill={cu ? "#EFF6FF" : "#F8FAFC"} stroke={cu ? COLORS.blue : "#CBD5E1"} strokeWidth={2} />
            <text x={winX + 10} y={y + 18} fontSize={11} fill="#1D4ED8" fontWeight={600}>
              窗口 {s + 1}
            </text>
            <text x={winX + 10} y={y + 38} fontSize={11} fill="#334155">
              {cu ? `服务第 ${cu.id} 位` : "空闲"}
            </text>
            {cu ? <circle cx={winX + 108} cy={y + 25} r={14} fill={COLORS.blue} /> : null}
          </g>
        );
      })}
      <rect x={620} y={40} width={90} height={60} rx={10} fill="#F0FDF4" stroke="#BBF7D0" strokeWidth={2} />
      <text x={665} y={62} textAnchor="middle" fontSize={11} fill="#166534">
        已完成
      </text>
      <text x={665} y={88} textAnchor="middle" fontSize={20} fill="#166534" fontWeight={700}>
        {done}
      </text>
    </svg>
  );
}

function countLE(sorted: number[], t: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** 第 94 课：服务窗口排队模拟器 */
export function QueueingTheoryLab() {
  const [lambda, setLambda] = useState(8);
  const [mu, setMu] = useState(10);
  const [c, setC] = useState(1);
  const [hours, setHours] = useState(8);
  const [seed, setSeed] = useState(94);
  const [speed, setSpeed] = useState(1);

  const errors = validateRates(lambda, mu, c);
  if (!(hours > 0) || hours > 2000) errors.push("模拟总时间需在 0～2000 小时之间");
  if (lambda * hours > 60000) errors.push("预计顾客数超过 60000，请缩短模拟时间");
  const valid = errors.length === 0;

  const input = useMemo(() => (valid ? generateCustomers(lambda, mu, hours, createRng(seed)) : []), [valid, lambda, mu, hours, seed]);
  const customers = useMemo(() => runQueue(input, c), [input, c]);
  const play = usePlayback(hours, SPEEDS[speed].seconds * 1.5);
  const clock = play.position;
  const snap = snapshotAt(customers, clock);
  const startedSoFar = customers.filter((cu) => cu.start <= clock);
  const avgWaitSoFar = startedSoFar.length ? startedSoFar.reduce((s, cu) => s + cu.wait, 0) / startedSoFar.length : NaN;

  const series = useMemo(() => {
    const arr = customers.map((cu) => cu.arrival).sort((a, b) => a - b);
    const st = customers.map((cu) => cu.start).sort((a, b) => a - b);
    const en = customers.map((cu) => cu.end).sort((a, b) => a - b);
    const N = 160;
    return Array.from({ length: N + 1 }, (_, i) => {
      const t = (hours * i) / N;
      return { t, queue: countLE(arr, t) - countLE(st, t), serving: countLE(st, t) - countLE(en, t) };
    });
  }, [customers, hours]);
  const seriesShown = series.filter((p) => p.t <= clock + 1e-9).map((p) => ({ ...p, label: fmtNum(p.t, 2) }));

  const compare = useMemo(
    () =>
      [1, 2, 3].map((cc) => {
        const sm = summarize(runQueue(input, cc), cc, hours);
        const th = mmc(lambda, mu, cc);
        return { c: cc, name: `${cc} 个窗口`, sm, th };
      }),
    [input, hours, lambda, mu],
  );
  const cmpWait = compare.map((r) => ({ name: r.name, sim: toMinutes(r.sm.avgWait), theory: r.th.stable ? toMinutes(r.th.Wq) : null }));
  const cmpQueue = compare.map((r) => ({ name: r.name, sim: r.sm.avgQueue, theory: r.th.stable ? r.th.Lq : null }));
  const cmpUtil = compare.map((r) => ({ name: r.name, sim: r.sm.utilization, theory: Math.min(1, r.th.rho) }));
  const cmpDone = compare.map((r) => ({ name: r.name, done: r.sm.completed, arrived: r.sm.arrived }));

  const th1 = mm1(lambda, mu);
  const thc = mmc(lambda, mu, c);
  const a = lambda / mu;

  const recent = customers.filter((cu) => cu.arrival <= clock).slice(-10).reverse();

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">银行参数（统一以“小时”为单位）</p>
          <LabeledNum label="每小时顾客到达数量 λ" unit="人/小时" value={lambda} onCommit={setLambda} step={1} min={0.1} max={500} />
          <LabeledNum label="每个窗口每小时服务数量 μ" unit="人/小时" value={mu} onCommit={setMu} step={1} min={0.1} max={500} />
          <div>
            <p className="text-xs text-[#64748B]">服务窗口数量 c</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5].map((v) => (
                <Chip key={v} active={c === v} onClick={() => setC(v)}>
                  {v} 个
                </Chip>
              ))}
            </div>
          </div>
          <LabeledNum label="模拟总时间" unit="小时" value={hours} onCommit={setHours} step={1} min={0.5} max={2000} />
          <p className="text-xs leading-5 text-[#64748B]">
            平均到达间隔 1/λ = {fmtNum(60 / lambda, 2)} 分钟；平均服务时间 1/μ = {fmtNum(60 / mu, 2)} 分钟。随机种子：{seed}
          </p>
          <ErrorList errors={errors} />
          {valid ? (
            <Notice tone={thc.stable ? "green" : "red"}>
              稳定性检查：每个窗口利用率 ρ = λ / (cμ) = {fmtNum(lambda, 2)} / ({c} × {fmtNum(mu, 2)}) = <b>{fmtNum(thc.rho, 3)}</b>
              {thc.stable ? " < 1，系统稳定，存在有限的稳态平均值。" : " ≥ 1，顾客来得比服务得快，队伍会越排越长，不存在有限的稳态平均排队长度（下面只显示模拟结果）。"}
            </Notice>
          ) : null}
        </div>

        <div className="min-w-0 space-y-3">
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
          {valid ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                <StatCard label="模拟时钟" value={clockText(clock)} />
                <StatCard label="已到达" value={snap.arrived} />
                <StatCard label="当前排队人数" value={snap.queue.length} tone="orange" />
                <StatCard label="正在服务" value={`${snap.serving.length} / ${c}`} tone="blue" />
                <StatCard label="已完成服务" value={snap.done} tone="green" />
                <StatCard label="平均等待（已开始服务者）" value={Number.isFinite(avgWaitSoFar) ? `${fmtNum(toMinutes(avgWaitSoFar), 1)} 分` : "—"} />
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#0F172A]">银行大厅（数字 = 顾客编号）</p>
                  <KindBadge kind="simulation" />
                </div>
                <BankHall queue={snap.queue} serving={snap.serving} done={snap.done} c={c} />
              </div>
              <ChartBox title="排队人数与服务人数随时间变化" height={220} note="由每位顾客的到达、开始服务、完成服务时刻精确计算。">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={seriesShown} margin={{ top: 8, right: 8, left: -18, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={AXIS_TICK} label={{ value: "时间（小时）", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                    <YAxis tick={AXIS_TICK} allowDecimals={false} />
                    <Tooltip labelFormatter={(l) => `t = ${l} 小时`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area type="stepAfter" dataKey="queue" name="排队人数" stroke={COLORS.orange} fill="#FED7AA" isAnimationActive={false} />
                    <Area type="stepAfter" dataKey="serving" name="正在服务" stroke={COLORS.blue} fill="#BFDBFE" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartBox>
            </>
          ) : null}
        </div>
      </div>

      {valid ? (
        <>
          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">每位顾客的等待时间（最近到达的 10 位）</p>
            <table className="w-full min-w-[560px] text-xs tabular-nums">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-2 py-1 text-left">顾客</th>
                  <th className="px-2 py-1 text-right">到达时刻</th>
                  <th className="px-2 py-1 text-right">开始服务</th>
                  <th className="px-2 py-1 text-right">完成服务</th>
                  <th className="px-2 py-1 text-right">排队等待</th>
                  <th className="px-2 py-1 text-right">窗口</th>
                  <th className="px-2 py-1 text-right">当前状态</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((cu) => {
                  const status = cu.end <= clock ? ["已完成", "text-[#166534]"] : cu.start <= clock ? ["服务中", "text-[#1D4ED8]"] : ["排队中", "text-[#9A3412]"];
                  return (
                    <tr key={cu.id} className="border-t border-[#F1F5F9]">
                      <td className="px-2 py-1">第 {cu.id} 位</td>
                      <td className="px-2 py-1 text-right">{clockText(cu.arrival)}</td>
                      <td className="px-2 py-1 text-right">{cu.start <= clock ? clockText(cu.start) : "—"}</td>
                      <td className="px-2 py-1 text-right">{cu.end <= clock ? clockText(cu.end) : "—"}</td>
                      <td className="px-2 py-1 text-right">{cu.start <= clock ? `${fmtNum(toMinutes(cu.wait), 1)} 分` : `已等 ${fmtNum(toMinutes(clock - cu.arrival), 1)} 分`}</td>
                      <td className="px-2 py-1 text-right">{cu.start <= clock ? cu.server + 1 : "—"}</td>
                      <td className={`px-2 py-1 text-right font-semibold ${status[1]}`}>{status[0]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {recent.length === 0 ? <p className="py-2 text-center text-xs text-[#64748B]">点击“开始模拟”，顾客会陆续到达。</p> : null}
          </div>

          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">{c === 1 ? "M/M/1 理论计算" : `M/M/${c} 理论计算（Erlang C 公式，不能直接套用 M/M/1）`}</p>
              <KindBadge kind="theory" />
            </div>
            {thc.stable ? (
              <div className="overflow-x-auto rounded-lg bg-[#F8FAFC] px-2 text-sm">
                {c === 1 ? (
                  <BlockMath
                    math={`\\begin{aligned}\\rho&=\\frac{\\lambda}{\\mu}=\\frac{${fmtNum(lambda, 2)}}{${fmtNum(mu, 2)}}=${fmtNum(th1.rho, 4)}\\\\L&=\\frac{\\rho}{1-\\rho}=\\frac{${fmtNum(th1.rho, 4)}}{${fmtNum(1 - th1.rho, 4)}}=${fmtNum(th1.L, 4)}\\text{ 人}\\\\L_q&=\\frac{\\rho^2}{1-\\rho}=${fmtNum(th1.Lq, 4)}\\text{ 人}\\\\W&=\\frac{1}{\\mu-\\lambda}=\\frac{1}{${fmtNum(mu - lambda, 2)}}=${fmtNum(th1.W, 4)}\\text{ 小时}=${fmtNum(toMinutes(th1.W), 2)}\\text{ 分钟}\\\\W_q&=\\frac{\\rho}{\\mu-\\lambda}=${fmtNum(th1.Wq, 4)}\\text{ 小时}=${fmtNum(toMinutes(th1.Wq), 2)}\\text{ 分钟}\\end{aligned}`}
                  />
                ) : (
                  <BlockMath
                    math={`\\begin{aligned}a&=\\frac{\\lambda}{\\mu}=${fmtNum(a, 4)},\\quad \\rho=\\frac{a}{c}=${fmtNum(thc.rho, 4)}\\\\P_0&=\\Big[\\sum_{n=0}^{${c - 1}}\\frac{a^n}{n!}+\\frac{a^{${c}}}{${c}!\\,(1-\\rho)}\\Big]^{-1}=${fmtNum(thc.P0, 4)}\\\\P(\\text{需要排队})&=\\frac{a^{${c}}}{${c}!\\,(1-\\rho)}P_0=${fmtNum(thc.Pwait, 4)}\\\\L_q&=P(\\text{需要排队})\\cdot\\frac{\\rho}{1-\\rho}=${fmtNum(thc.Lq, 4)}\\text{ 人}\\\\W_q&=\\frac{L_q}{\\lambda}=${fmtNum(thc.Wq, 4)}\\text{ 小时}=${fmtNum(toMinutes(thc.Wq), 2)}\\text{ 分钟}\\\\W&=W_q+\\frac1\\mu=${fmtNum(toMinutes(thc.W), 2)}\\text{ 分钟},\\quad L=\\lambda W=${fmtNum(thc.L, 4)}\\text{ 人}\\end{aligned}`}
                  />
                )}
              </div>
            ) : (
              <Notice tone="red">ρ ≥ 1：理论稳态公式不适用（分母 1 − ρ ≤ 0 会得到负数或无穷大），因此不显示理论值。请观察模拟中队伍的增长。</Notice>
            )}
          </div>

          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">不同窗口数量的比较（同一批随机顾客，模拟 {fmtNum(hours, 1)} 小时）</p>
              <KindBadge kind="simulation" />
              <KindBadge kind="theory" />
            </div>
            <p className="text-xs leading-6 text-[#64748B]">
              橙柱 = 随机模拟结果；蓝柱 = M/M/c 稳态理论值（ρ ≥ 1 时不存在，不画）。模拟从空银行开始、时间有限，所以会与稳态理论有差距；把模拟总时间调大（例如 500 小时）后两者会更接近。
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <ChartBox title="平均排队等待时间（分钟）" height={210}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cmpWait} margin={{ top: 8, right: 8, left: -14, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} />
                    <Tooltip formatter={(v) => (v === null ? "不存在" : `${fmtNum(Number(v), 2)} 分钟`)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="sim" name="模拟" fill={COLORS.orange} isAnimationActive={false} />
                    <Bar dataKey="theory" name="理论 Wq" fill={COLORS.blue} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartBox>
              <ChartBox title="平均排队人数（人）" height={210}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cmpQueue} margin={{ top: 8, right: 8, left: -14, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} />
                    <Tooltip formatter={(v) => (v === null ? "不存在" : `${fmtNum(Number(v), 3)} 人`)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="sim" name="模拟（时间平均）" fill={COLORS.orange} isAnimationActive={false} />
                    <Bar dataKey="theory" name="理论 Lq" fill={COLORS.blue} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartBox>
              <ChartBox title="服务窗口利用率" height={210}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cmpUtil} margin={{ top: 8, right: 8, left: -14, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
                    <Tooltip formatter={(v) => fmtPercent(Number(v))} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="sim" name="模拟" fill={COLORS.orange} isAnimationActive={false} />
                    <Bar dataKey="theory" name="理论 ρ（封顶 100%）" fill={COLORS.blue} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartBox>
              <ChartBox title="顾客完成数量（人）" height={210}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cmpDone} margin={{ top: 8, right: 8, left: -14, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} allowDecimals={false} />
                    <Tooltip formatter={(v) => `${v} 人`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="arrived" name="到达人数" fill="#CBD5E1" isAnimationActive={false} />
                    <Bar dataKey="done" name="完成人数" fill={COLORS.green} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartBox>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-xs tabular-nums">
                <thead className="bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-2 py-1 text-left">窗口数</th>
                    <th className="px-2 py-1 text-right">ρ = λ/(cμ)</th>
                    <th className="px-2 py-1 text-right">理论 Wq（分）</th>
                    <th className="px-2 py-1 text-right">模拟平均等待（分）</th>
                    <th className="px-2 py-1 text-right">理论 Lq</th>
                    <th className="px-2 py-1 text-right">模拟平均排队</th>
                    <th className="px-2 py-1 text-right">模拟最长等待（分）</th>
                    <th className="px-2 py-1 text-right">结束时仍在排队</th>
                  </tr>
                </thead>
                <tbody>
                  {compare.map((r) => (
                    <tr key={r.c} className={`border-t border-[#F1F5F9] ${r.c === c ? "bg-[#EFF6FF]" : ""}`}>
                      <td className="px-2 py-1">{r.name}</td>
                      <td className={`px-2 py-1 text-right ${r.th.stable ? "" : "text-[#B91C1C]"}`}>{fmtNum(r.th.rho, 3)}{r.th.stable ? "" : "（不稳定）"}</td>
                      <td className="px-2 py-1 text-right">{r.th.stable ? fmtNum(toMinutes(r.th.Wq), 2) : "不存在"}</td>
                      <td className="px-2 py-1 text-right">{fmtNum(toMinutes(r.sm.avgWait), 2)}</td>
                      <td className="px-2 py-1 text-right">{r.th.stable ? fmtNum(r.th.Lq, 3) : "不存在"}</td>
                      <td className="px-2 py-1 text-right">{fmtNum(r.sm.avgQueue, 3)}</td>
                      <td className="px-2 py-1 text-right">{fmtNum(toMinutes(r.sm.maxWait), 1)}</td>
                      <td className="px-2 py-1 text-right">{r.sm.queueAtEnd}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
