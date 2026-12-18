"use client";

import { useState } from "react";
import { BlockMath } from "react-katex";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Dices, RotateCcw, Undo2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { AXIS_TICK, COLORS, ChartBox, ErrorList, fmtNum, fmtPercent } from "../../phase18/components/LabKit";
import { PercentField } from "../components/PercentField";
import {
  DEFAULT_TEST,
  RESULT_LABEL,
  bayesUpdate,
  posteriorOf,
  posteriorVsPrior,
  sequentialPosterior,
  simulateInspections,
  validateTestParams,
  type TestParams,
  type TestResult,
} from "../utils/bayesian-inference";

const SENS_GRID = [0.6, 0.7, 0.8, 0.85, 0.9, 0.95, 0.99];
const FPR_GRID = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3];

const pct = (v: number) => `${Math.round(v * 100)}%`;

function heatColor(v: number): string {
  if (!Number.isFinite(v)) return "#F1F5F9";
  const a = Math.min(1, Math.max(0, v));
  return `rgba(37, 99, 235, ${0.08 + a * 0.82})`;
}

/** 第 96 课：贝叶斯检测判断实验室 */
export function BayesianInferenceLab() {
  const [params, setParams] = useState<TestParams>(DEFAULT_TEST);
  const [result, setResult] = useState<TestResult>("positive");
  const [independent, setIndependent] = useState(true);
  const [dependence, setDependence] = useState(0.6);
  const [sequence, setSequence] = useState<TestResult[]>(["positive", "positive"]);
  const [truth, setTruth] = useState<boolean | null>(null);
  const [simN, setSimN] = useState(5);

  const errors = validateTestParams(params);
  const set = (patch: Partial<TestParams>) => setParams((p) => ({ ...p, ...patch }));
  const b = bayesUpdate(params, result);
  const per = 1000;
  const c = independent ? 0 : dependence;
  const steps = sequentialPosterior(params, sequence, c);
  const last = steps[steps.length - 1];

  const priorPost = [
    { name: "检测前（先验）", fault: params.prior, normal: 1 - params.prior },
    { name: `检测后（结果：${result === "positive" ? "异常" : "正常"}）`, fault: b.posterior, normal: 1 - b.posterior },
  ];
  const groups = [
    { name: `故障产品（${fmtNum(per * params.prior, 0)} 件）`, pos: per * b.table.faultPos, neg: per * b.table.faultNeg },
    { name: `正常产品（${fmtNum(per * (1 - params.prior), 0)} 件）`, pos: per * b.table.normalPos, neg: per * b.table.normalNeg },
  ];
  const curve = posteriorVsPrior(params);

  const symbol = result === "positive" ? "+" : "-";
  const likF = result === "positive" ? "P(+\\mid F)" : "P(-\\mid F)";
  const likN = result === "positive" ? "P(+\\mid N)" : "P(-\\mid N)";
  const tex = [
    `P(${symbol})=${likF}P(F)+${likN}P(N)=${fmtNum(b.likFault, 4)}\\times${fmtNum(params.prior, 4)}+${fmtNum(b.likNormal, 4)}\\times${fmtNum(1 - params.prior, 4)}=${fmtNum(b.evidence, 4)}`,
    `P(F\\mid ${symbol})=\\frac{${likF}P(F)}{P(${symbol})}=\\frac{${fmtNum(b.jointFault, 4)}}{${fmtNum(b.evidence, 4)}}=${Number.isFinite(b.posterior) ? fmtNum(b.posterior, 4) : "\\text{无定义}"}`,
  ];

  const addResult = (r: TestResult) => {
    setSequence((s) => (s.length >= 20 ? s : [...s, r]));
    setTruth(null);
  };
  const simulate = () => {
    const sim = simulateInspections(params, simN, c, createRng(randomSeed()));
    setSequence(sim.results);
    setTruth(sim.faulty);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">检测参数</p>
          <PercentField label="先验故障率 P(F)" value={params.prior} onChange={(v) => set({ prior: v })} hint="获得检测结果之前，根据历史数据判断的故障概率" />
          <PercentField label="检测灵敏度 P(+|F)" value={params.sensitivity} onChange={(v) => set({ sensitivity: v })} hint="故障产品被检测为异常的概率" />
          <PercentField label="误报率 P(+|N)" value={params.falsePositive} onChange={(v) => set({ falsePositive: v })} hint="正常产品被误判为异常的概率" />
          <div className="space-y-1">
            <p className="text-sm text-[#475569]">本次检测结果</p>
            <div className="flex flex-wrap gap-2">
              <Chip active={result === "positive"} onClick={() => setResult("positive")}>
                异常（报警）
              </Chip>
              <Chip active={result === "negative"} onClick={() => setResult("negative")}>
                正常（未报警）
              </Chip>
            </div>
          </div>
          <ActionButton
            onClick={() => {
              setParams(DEFAULT_TEST);
              setResult("positive");
            }}
          >
            <RotateCcw className="h-4 w-4" />
            恢复默认参数（20%、85%、10%）
          </ActionButton>
        </div>

        <div className="min-w-0 space-y-3">
          <ErrorList errors={errors} />
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            <StatCard label="检测前故障概率 P(F)" value={fmtPercent(params.prior, 2)} />
            <StatCard label="检测结果" value={RESULT_LABEL[result]} tone={result === "positive" ? "orange" : "green"} />
            <StatCard
              label={`检测后故障概率 P(F|${symbol})`}
              value={Number.isFinite(b.posterior) ? fmtPercent(b.posterior, 2) : "无定义"}
              tone="blue"
              hint={Number.isFinite(b.posterior) ? `比检测前${b.posterior >= params.prior ? "提高" : "降低"} ${fmtNum(Math.abs(b.posterior - params.prior) * 100, 2)} 个百分点` : "这种检测结果在当前参数下不可能出现"}
            />
            <StatCard label="正确检出 P(F 且 +)" value={fmtPercent(b.truePositive, 2)} tone="green" hint="故障产品被正确报警" />
            <StatCard label="误报 P(N 且 +)" value={fmtPercent(b.falseAlarm, 2)} tone="red" hint={`所有报警中误报占 ${fmtPercent(b.falseAlarmShare, 1)}`} />
            <StatCard label="检测判断正确的概率" value={fmtPercent(b.accuracy, 2)} hint="P(F 且 +) + P(N 且 −)" />
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm">
            <BlockMath math={tex[0]} />
            <BlockMath math={tex[1]} />
          </div>
          <p className="text-xs leading-6 text-[#64748B]">
            似然比 {likF} / {likN} = {fmtNum(b.likFault, 3)} / {fmtNum(b.likNormal, 3)} = {Number.isFinite(b.likelihoodRatio) ? fmtNum(b.likelihoodRatio, 3) : "∞"}：大于 1 时该结果支持“故障”，小于 1 时支持“正常”。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <ChartBox title="检测前 vs 检测后：故障与正常的概率" note="蓝色 = 故障，绿色 = 正常。两根柱子的高度都等于 1。">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={priorPost} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={AXIS_TICK} />
              <YAxis domain={[0, 1]} tick={AXIS_TICK} tickFormatter={pct} />
              <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="fault" name="故障" stackId="a" fill={COLORS.blue} isAnimationActive={false} />
              <Bar dataKey="normal" name="正常" stackId="a" fill={COLORS.green} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title={`每 ${per} 件产品中：故障产品与正常产品的检测结果对比`} note={`报警的产品共 ${fmtNum(per * (b.table.faultPos + b.table.normalPos), 1)} 件，其中真正故障的 ${fmtNum(per * b.table.faultPos, 1)} 件——这就是 P(F|+) 的“自然频数”解释。`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={groups} margin={{ top: 8, right: 8, left: -6, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={AXIS_TICK} />
              <YAxis tick={AXIS_TICK} />
              <Tooltip formatter={(v) => `${fmtNum(Number(v), 1)} 件`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="pos" name="检测为异常" fill={COLORS.orange} isAnimationActive={false} />
              <Bar dataKey="neg" name="检测为正常" fill={COLORS.slate} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title="不同先验故障率下的后验故障概率" note="灰色对角线：后验 = 先验（检测没有提供信息）。橙线高于对角线：报警让故障概率上升；绿线低于对角线：未报警让故障概率下降。红点 = 当前参数。">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="prior" type="number" domain={[0, 1]} tick={AXIS_TICK} tickFormatter={pct} label={{ value: "先验 P(F)", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis domain={[0, 1]} tick={AXIS_TICK} tickFormatter={pct} />
              <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} labelFormatter={(l) => `先验 = ${fmtPercent(Number(l), 0)}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#CBD5E1" strokeDasharray="4 4" />
              <Line dataKey="pos" name="检测为异常后" stroke={COLORS.orange} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="neg" name="检测为正常后" stroke={COLORS.green} strokeWidth={2} dot={false} isAnimationActive={false} />
              {Number.isFinite(b.posterior) ? <ReferenceDot x={params.prior} y={b.posterior} r={5} fill={COLORS.red} /> : null}
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">
            不同检测参数下的后验 P(F|{symbol})（先验 {fmtPercent(params.prior, 1)}）
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-xs tabular-nums">
              <thead>
                <tr className="text-[#64748B]">
                  <th className="px-1 py-1 text-left">灵敏度 ＼ 误报率</th>
                  {FPR_GRID.map((f) => (
                    <th key={f} className="px-1 py-1 text-right">
                      {pct(f)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SENS_GRID.map((s) => (
                  <tr key={s}>
                    <td className="px-1 py-1 text-[#64748B]">{pct(s)}</td>
                    {FPR_GRID.map((f) => {
                      const v = posteriorOf({ prior: params.prior, sensitivity: s, falsePositive: f }, result);
                      const current = Math.abs(s - params.sensitivity) < 1e-9 && Math.abs(f - params.falsePositive) < 1e-9;
                      return (
                        <td
                          key={f}
                          className={`px-1 py-1 text-right ${v > 0.55 ? "text-white" : "text-[#0F172A]"} ${current ? "outline outline-2 outline-[#DC2626]" : ""}`}
                          style={{ background: heatColor(v) }}
                        >
                          {Number.isFinite(v) ? fmtPercent(v, 1) : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-xs leading-6 text-[#64748B]">颜色越深后验越高。报警时，降低误报率（向左）往往比提高灵敏度（向下）更能提高“报警后真故障”的概率；红框 = 当前参数（若在表格中）。</p>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">连续证据实验：同一件产品接受多次检测</p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={independent} onChange={(e) => setIndependent(e.target.checked)} className="h-4 w-4 accent-[#2563EB]" />
            假设各次检测在给定真实状态下条件独立
          </label>
          {!independent ? (
            <label className="flex items-center gap-2 text-xs text-[#475569]">
              重复测量的相关程度 c
              <input type="range" min={0} max={1} step={0.05} value={dependence} onChange={(e) => setDependence(Number(e.target.value))} aria-label="重复测量相关程度" />
              <b className="w-10 text-[#0F172A]">{fmtNum(dependence, 2)}</b>
            </label>
          ) : null}
        </div>
        {independent ? (
          <Notice tone="orange">
            当前采用<b>条件独立假设</b>：已知产品真实状态（故障或正常）时，各次检测结果互不影响，每次检测都是一份全新的证据，可以把似然逐次相乘。这个假设只适用于不同设备、不同原理或真正独立的复检；同一台设备对同一缺陷的重复测量通常<b>不</b>满足它。
          </Notice>
        ) : (
          <Notice tone="blue">
            当前模型：第 1 次之后的每次检测，以概率 c = {fmtNum(dependence, 2)} 只是重复第 1 次的结果（同一设备的系统性偏差，没有新信息），以概率 1 − c 是一次条件独立的新检测。c = 0 等价于条件独立；c = 1 表示后续检测完全没有新信息。灰色虚线是“错误地当作独立证据”的结果，用来对比。
          </Notice>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => addResult("positive")}>添加一次“异常”</ActionButton>
          <ActionButton onClick={() => addResult("negative")}>添加一次“正常”</ActionButton>
          <ActionButton
            onClick={() => {
              setSequence((s) => s.slice(0, -1));
              setTruth(null);
            }}
            disabled={sequence.length === 0}
          >
            <Undo2 className="h-4 w-4" />
            撤销
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSequence([]);
              setTruth(null);
            }}
          >
            清空
          </ActionButton>
          <span className="ml-2 flex items-center gap-1 text-xs text-[#64748B]">
            随机模拟
            <select value={simN} onChange={(e) => setSimN(Number(e.target.value))} className="rounded-md border border-[#CBD5E1] px-1 py-1 text-xs" aria-label="模拟检测次数">
              {[3, 5, 8, 10, 15].map((n) => (
                <option key={n} value={n}>
                  {n} 次
                </option>
              ))}
            </select>
          </span>
          <ActionButton variant="primary" onClick={simulate}>
            <Dices className="h-4 w-4" />
            随机抽一件产品并检测
          </ActionButton>
        </div>
        <div className="flex flex-wrap gap-1">
          {sequence.length === 0 ? <span className="text-xs text-[#94A3B8]">还没有检测结果</span> : null}
          {sequence.map((r, i) => (
            <span key={i} className={`rounded-md px-2 py-0.5 text-xs font-semibold ${r === "positive" ? "bg-[#FFF7ED] text-[#9A3412]" : "bg-[#F0FDF4] text-[#166534]"}`}>
              第{i + 1}次：{r === "positive" ? "异常" : "正常"}
            </span>
          ))}
        </div>
        {truth !== null ? (
          <Notice tone={truth ? "red" : "green"}>
            模拟揭晓：这件产品实际上{truth ? "是故障产品" : "是正常产品"}。最终后验 = {Number.isFinite(last.posterior) ? fmtPercent(last.posterior, 2) : "无定义"}。多做几次模拟可以看到：后验很高的产品大多确实故障，但并非全部。
          </Notice>
        ) : null}
        {!Number.isFinite(last.posterior) ? <Notice tone="red">在 c = 1 的模型下，后续结果必须与第 1 次相同；出现不同结果说明模型与数据矛盾，后验无定义。</Notice> : null}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
          <ChartBox title="每多一次检测，故障概率如何更新" height={260}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={steps} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="n" type="number" domain={[0, Math.max(1, sequence.length)]} allowDecimals={false} tick={AXIS_TICK} label={{ value: "已完成的检测次数", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                <YAxis domain={[0, 1]} tick={AXIS_TICK} tickFormatter={pct} />
                <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} labelFormatter={(l) => `第 ${l} 次之后`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={params.prior} stroke="#94A3B8" strokeDasharray="2 3" />
                <Line dataKey="posterior" name={independent ? "后验（条件独立）" : `后验（相关程度 c = ${fmtNum(dependence, 2)}）`} stroke={COLORS.blue} strokeWidth={2.5} isAnimationActive={false} />
                {!independent ? <Line dataKey="naive" name="错误：当作独立证据" stroke={COLORS.slate} strokeDasharray="5 4" strokeWidth={1.5} isAnimationActive={false} /> : null}
              </LineChart>
            </ResponsiveContainer>
          </ChartBox>
          <div className="max-h-[300px] overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
            <table className="w-full text-xs tabular-nums">
              <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-1 py-1 text-left">次数</th>
                  <th className="px-1 py-1 text-left">结果</th>
                  <th className="px-1 py-1 text-right">后验</th>
                  {!independent ? <th className="px-1 py-1 text-right">当作独立</th> : null}
                </tr>
              </thead>
              <tbody>
                {steps.map((s) => (
                  <tr key={s.n} className="border-t border-[#F1F5F9]">
                    <td className="px-1 py-1">{s.n === 0 ? "检测前" : s.n}</td>
                    <td className="px-1 py-1">{s.result ? (s.result === "positive" ? "异常" : "正常") : "—"}</td>
                    <td className="px-1 py-1 text-right font-semibold">{Number.isFinite(s.posterior) ? fmtPercent(s.posterior, 2) : "无定义"}</td>
                    {!independent ? <td className="px-1 py-1 text-right text-[#64748B]">{fmtPercent(s.naive, 2)}</td> : null}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs leading-5 text-[#64748B]">每一步都把上一步的后验当作新的先验，再乘以这次结果的似然。</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Notice tone="green">后验是“结合证据之后”的判断，不是确定结论：即使连续报警，只要误报率大于 0，产品仍有可能是正常的。</Notice>
          <Notice tone="orange">同一检测设备的重复测量如果被当作独立证据，后验会被过度推向 0 或 1（过度自信）。是否独立要由检测方式决定，而不是由计算方便决定。</Notice>
        </div>
      </div>
    </div>
  );
}
