"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { BlockMath } from "react-katex";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, Factory, RotateCcw, Upload } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { LabeledNum } from "../../phase17/components/NumInput";
import { KMChart } from "../../phase18/components/KMChart";
import { AXIS_TICK, COLORS, ChartBox, fmtNum, fmtPercent } from "../../phase18/components/LabKit";
import { kaplanMeier, parseCsv, simulateMachines, survivalAt, toCsv, type SurvivalRecord } from "../../phase18/utils/survival-analysis";
import { PercentField } from "../components/PercentField";
import { downloadText, readFileText, toCsvText } from "../utils/csv";
import {
  MODEL_LABEL,
  SAMPLE_FLEET,
  conditionalFailure,
  expSurvival,
  fitExponential,
  fitWeibull,
  gammaPdf,
  gammaPosterior,
  poissonBinomial,
  quantileCount,
  weibullHazard,
  weibullSurvival,
  type ModelKind,
} from "../utils/failure-prediction";

/** 第 99 课：设备故障预测分析 */
export function FailurePredictionLab() {
  const [records, setRecords] = useState<SurvivalRecord[]>(SAMPLE_FLEET);
  const [csvText, setCsvText] = useState("");
  const [csvMsg, setCsvMsg] = useState<string[] | null>(null);
  const [model, setModel] = useState<ModelKind>("weibull");
  const [horizon, setHorizon] = useState(200);
  const [threshold, setThreshold] = useState(0.3);
  const [queryAge, setQueryAge] = useState(600);
  const [priorShape, setPriorShape] = useState(2);
  const [priorRate, setPriorRate] = useState(2000);
  const [gen, setGen] = useState({ n: 40, shape: 2, scale: 900, study: 1200 });
  const fileRef = useRef<HTMLInputElement>(null);

  const km = kaplanMeier(records);
  const ex = fitExponential(records);
  const wb = fitWeibull(records);
  const post = gammaPosterior(records, priorShape, priorRate);
  const better = ex.ok && wb.ok ? (wb.aic < ex.aic ? "weibull" : "exponential") : null;

  const S = (kind: ModelKind) => (t: number): number => {
    if (kind === "exponential") return ex.ok ? expSurvival(t, ex.rate) : Number.NaN;
    if (kind === "weibull") return wb.ok ? weibullSurvival(t, wb.shape, wb.scale) : Number.NaN;
    return survivalAt(km, t) ?? Number.NaN;
  };
  const cond = (kind: ModelKind, t: number) => conditionalFailure(S(kind), t, horizon);

  const running = records.filter((r) => !r.event).sort((a, b) => b.time - a.time);
  const fleet = running.map((r) => ({ ...r, p: cond(model, r.time) }));
  const fleetValid = fleet.filter((f) => Number.isFinite(f.p));
  const dist = poissonBinomial(fleetValid.map((f) => f.p));
  const expected = fleetValid.reduce((s, f) => s + f.p, 0);
  const spares = quantileCount(dist, 0.95);
  const flagged = fleetValid.filter((f) => f.p >= threshold).length;

  const tMax = Math.max(km.maxTime * 1.3, queryAge + horizon, 100);
  const hazard = Array.from({ length: 81 }, (_, i) => {
    const t = (tMax * (i + 0.5)) / 81;
    return { t: Math.round(t), exp: ex.ok ? ex.rate * 1000 : null, wb: wb.ok ? weibullHazard(t, wb.shape, wb.scale) * 1000 : null };
  });
  const rateMax = Math.max(post.upper * 1.6, (post.priorMean || 0) * 3, 1e-6);
  const gammaCurve = Array.from({ length: 121 }, (_, i) => {
    const x = (rateMax * i) / 120;
    return { x: x * 1000, prior: gammaPdf(x, priorShape, priorRate) / 1000, post: gammaPdf(x, post.shape, post.rate) / 1000 };
  });
  const distData = dist.slice(0, Math.max(8, spares + 4)).map((p, k) => ({ k, p }));

  const importCsv = (text: string) => {
    const res = parseCsv(text);
    if (res.records.length === 0) {
      setCsvMsg(["没有识别到有效数据行。", ...res.errors]);
      return;
    }
    setRecords(res.records);
    setCsvMsg([`已导入 ${res.records.length} 台设备。`, ...res.errors.map((e) => `已跳过：${e}`)]);
  };
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await readFileText(file);
    setCsvText(text);
    importCsv(text);
  };
  const exportForecast = () =>
    downloadText(
      "设备故障预测.csv",
      toCsvText(
        ["设备编号", "已运行小时", `未来${horizon}小时故障概率_KM`, `未来${horizon}小时故障概率_指数`, `未来${horizon}小时故障概率_威布尔`, "建议"],
        running.map((r) => {
          const p = cond(model, r.time);
          const f = (v: number) => (Number.isFinite(v) ? Number(v.toFixed(6)) : "无法估计");
          return [r.id, r.time, f(cond("km", r.time)), f(cond("exponential", r.time)), f(cond("weibull", r.time)), Number.isFinite(p) && p >= threshold ? "预防性维护" : "继续运行"];
        }),
      ),
    );

  const qExp = cond("exponential", queryAge);
  const qWb = cond("weibull", queryAge);
  const qKm = cond("km", queryAge);
  const wbTex = wb.ok
    ? `P(T\\le ${queryAge + horizon}\\mid T>${queryAge})=1-\\frac{S(${queryAge + horizon})}{S(${queryAge})}=1-\\frac{e^{-(${queryAge + horizon}/${fmtNum(wb.scale, 1)})^{${fmtNum(wb.shape, 3)}}}}{e^{-(${queryAge}/${fmtNum(wb.scale, 1)})^{${fmtNum(wb.shape, 3)}}}}=${fmtNum(qWb, 4)}`
    : "";

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">① 设备运行数据</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              onClick={() => {
                setRecords(SAMPLE_FLEET);
                setCsvMsg(null);
              }}
            >
              <RotateCcw className="h-4 w-4" />
              恢复示例数据（40 台）
            </ActionButton>
            <ActionButton
              onClick={() => {
                setRecords(simulateMachines(gen.n, gen.shape, gen.scale, gen.study, createRng(randomSeed())));
                setCsvMsg([`已生成 ${gen.n} 台设备：真实寿命 ~ 威布尔(形状 ${gen.shape}，尺度 ${gen.scale} 小时)，观察期为 ${Math.round(gen.study * 0.3)}～${gen.study} 小时，到期仍正常的记为右删失。`]);
              }}
            >
              <Factory className="h-4 w-4" />
              生成模拟设备数据
            </ActionButton>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <LabeledNum label="设备台数" value={gen.n} onCommit={(v) => setGen((g) => ({ ...g, n: Math.round(v) }))} step={10} min={5} max={500} />
            <LabeledNum label="真实形状 k" value={gen.shape} onCommit={(v) => setGen((g) => ({ ...g, shape: v }))} step={0.1} min={0.3} max={6} />
            <LabeledNum label="真实尺度 η" unit="小时" value={gen.scale} onCommit={(v) => setGen((g) => ({ ...g, scale: v }))} step={50} min={10} />
            <LabeledNum label="最长观察" unit="小时" value={gen.study} onCommit={(v) => setGen((g) => ({ ...g, study: v }))} step={100} min={10} />
          </div>
          <p className="text-xs leading-5 text-[#64748B]">真实参数只用于生成模拟数据；下面的分析只看数据本身，看看能否把它们估计回来。</p>
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">CSV 导入 / 导出</p>
          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder={"编号,时间,是否故障\nM001,420,1\nM002,800,0"}
            aria-label="设备数据 CSV"
            className="w-full resize-y rounded-lg border border-[#CBD5E1] px-2 py-1 font-mono text-xs leading-5 outline-none focus:border-[#2563EB]"
          />
          <p className="text-xs text-[#64748B]">每行：编号,运行时间（小时）,是否故障（1 = 已故障，0 = 仍在运行 / 删失）。</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => importCsv(csvText)}>
              <Upload className="h-4 w-4" />
              导入文本
            </ActionButton>
            <ActionButton onClick={() => fileRef.current?.click()}>选择文件</ActionButton>
            <ActionButton onClick={() => downloadText("设备运行数据.csv", toCsv(records))}>
              <Download className="h-4 w-4" />
              导出数据
            </ActionButton>
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={onFile} />
          </div>
          {csvMsg ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs leading-5 text-[#334155]">
              {csvMsg.slice(0, 5).map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
        <StatCard label="设备总数" value={km.total} />
        <StatCard label="已故障 d" value={km.events} tone="red" />
        <StatCard label="仍在运行（删失）" value={km.censored} tone="orange" />
        <StatCard label="总运行时间 Σt" value={`${Math.round(ex.exposure).toLocaleString()} h`} />
        <StatCard label="指数：λ̂ = d / Σt" value={ex.ok ? `${fmtNum(ex.rate * 1000, 3)} /千小时` : "—"} tone="blue" hint={ex.ok ? `平均寿命 1/λ̂ = ${fmtNum(ex.mean, 0)} 小时` : "至少需要 1 次故障"} />
        <StatCard label="威布尔：形状 k̂" value={wb.ok ? fmtNum(wb.shape, 3) : "—"} tone="blue" hint={wb.ok ? (wb.shape > 1.1 ? "k > 1：风险率随运行时间上升（老化）" : wb.shape < 0.9 ? "k < 1：早期故障为主" : "k ≈ 1：接近恒定风险率") : undefined} />
        <StatCard label="威布尔：尺度 η̂" value={wb.ok ? `${fmtNum(wb.scale, 0)} h` : "—"} hint="约 63.2% 的设备在 η 之前故障" />
        <StatCard label="AIC 更小的模型" value={better === "weibull" ? "威布尔" : better === "exponential" ? "指数" : "—"} tone="green" hint={ex.ok && wb.ok ? `指数 ${fmtNum(ex.aic, 1)}｜威布尔 ${fmtNum(wb.aic, 1)}` : undefined} />
      </div>
      {wb.atBound ? <Notice tone="orange">威布尔形状参数到达搜索边界（数据几乎没有离散或故障太少），拟合结果不可靠。</Notice> : null}
      {!ex.ok ? <Notice tone="red">数据中没有观察到故障，无法估计故障率。可以先用下面的贝叶斯先验做粗略判断。</Notice> : null}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">② 模型检验：Kaplan–Meier（数据）vs 拟合模型</p>
          <KMChart
            km={km}
            records={records}
            queryTime={queryAge}
            xMax={tMax}
            extra={[
              ...(ex.ok ? [{ label: "指数", color: COLORS.orange, dash: "6 4", f: (t: number) => expSurvival(t, ex.rate) }] : []),
              ...(wb.ok ? [{ label: "威布尔", color: COLORS.green, dash: "2 0", f: (t: number) => weibullSurvival(t, wb.shape, wb.scale) }] : []),
            ]}
            ariaLabel="Kaplan-Meier 曲线与指数、威布尔拟合曲线"
          />
          <div className="mt-1 flex flex-wrap gap-3 text-xs">
            <span className="text-[#2563EB]">━ Kaplan–Meier（不假设分布）</span>
            <span className="text-[#F59E0B]">╍ 指数模型</span>
            <span className="text-[#16A34A]">━ 威布尔模型</span>
          </div>
          <p className="mt-1 text-xs leading-5 text-[#64748B]">哪条拟合曲线更贴近蓝色阶梯，哪个模型就更符合数据；AIC 用数字回答同一个问题（越小越好，并惩罚参数个数）。</p>
        </div>
        <ChartBox title="风险率 h(t)：每千小时的瞬时故障强度" note="指数模型的风险率是水平线（无记忆，不老化）；威布尔 k > 1 时风险率随运行时间上升——这正是“老设备更容易坏”的数学表达。">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={hazard} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="t" type="number" domain={[0, "dataMax"]} tick={AXIS_TICK} label={{ value: "运行时间（小时）", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis tick={AXIS_TICK} />
              <Tooltip formatter={(v) => `${fmtNum(Number(v), 3)} /千小时`} labelFormatter={(l) => `t = ${l} 小时`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line dataKey="exp" name="指数 λ̂" stroke={COLORS.orange} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
              <Line dataKey="wb" name="威布尔 h(t)" stroke={COLORS.green} strokeWidth={2} dot={false} isAnimationActive={false} />
              <ReferenceLine x={queryAge} stroke={COLORS.purple} strokeDasharray="3 3" />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">③ 单台设备预测：已运行 t 小时仍正常，接下来 Δ 小时内故障的概率</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <LabeledNum label="已运行时间 t" unit="小时" value={queryAge} onCommit={setQueryAge} step={50} min={0} />
          <LabeledNum label="预测时长 Δ" unit="小时" value={horizon} onCommit={setHorizon} step={50} min={1} />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <StatCard label="Kaplan–Meier" value={Number.isFinite(qKm) ? fmtPercent(qKm, 2) : "无法估计"} hint={Number.isFinite(qKm) ? "1 − Ŝ(t+Δ)/Ŝ(t)" : `t + Δ 超出最长观察时间 ${km.maxTime} 小时`} />
          <StatCard label="指数模型" value={fmtPercent(qExp, 2)} tone="orange" hint="= 1 − e^(−λΔ)，与已运行多久无关（无记忆性）" />
          <StatCard label="威布尔模型" value={fmtPercent(qWb, 2)} tone="green" hint={wb.ok && wb.shape > 1 ? "运行越久，同样 Δ 内的故障概率越大" : undefined} />
        </div>
        {wbTex ? (
          <div className="overflow-x-auto rounded-lg bg-[#F8FAFC] px-2 text-sm">
            <BlockMath math={wbTex} />
          </div>
        ) : null}
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">④ 设备群预测与维护建议（仍在运行的 {running.length} 台设备）</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#64748B]">使用的模型</span>
          {(["weibull", "exponential", "km"] as ModelKind[]).map((m) => (
            <Chip key={m} active={model === m} onClick={() => setModel(m)}>
              {MODEL_LABEL[m]}
            </Chip>
          ))}
        </div>
        <div className="max-w-sm">
          <PercentField label="预防性维护阈值" value={threshold} onChange={setThreshold} min={0.01} max={0.9} step={0.01} hint="未来 Δ 小时故障概率 ≥ 阈值的设备，建议安排预防性维护" />
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <StatCard label={`未来 ${horizon} 小时预计故障台数`} value={fmtNum(expected, 2)} tone="red" hint="E = Σ 各台设备的条件故障概率" />
          <StatCard label="95% 情况下够用的备件数" value={`${spares} 件`} tone="blue" hint={`P(故障台数 ≤ ${spares}) = ${fmtPercent(dist.slice(0, spares + 1).reduce((a, b) => a + b, 0), 1)}`} />
          <StatCard label="建议预防性维护" value={`${flagged} 台`} tone="orange" />
          <StatCard label="无法估计的设备" value={`${fleet.length - fleetValid.length} 台`} hint={model === "km" ? "Kaplan–Meier 无法外推到最长观察时间之后" : undefined} />
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <ChartBox title={`未来 ${horizon} 小时故障台数的概率分布（泊松二项分布）`} note="每台设备的故障概率不同，假设各设备之间相互独立，用逐台递推得到精确分布。">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distData} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="k" tick={AXIS_TICK} label={{ value: "故障台数", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} labelFormatter={(l) => `${l} 台`} />
                <Bar dataKey="p" name="概率" fill={COLORS.red} isAnimationActive={false} />
                <ReferenceLine x={spares} stroke={COLORS.blue} strokeDasharray="4 3" />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-2">
            <div className="max-h-[280px] overflow-y-auto">
              <table className="w-full text-xs tabular-nums">
                <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-1 py-1 text-left">设备</th>
                    <th className="px-1 py-1 text-right">已运行</th>
                    <th className="px-1 py-1 text-right">未来 {horizon}h 故障概率</th>
                    <th className="px-1 py-1 text-left">建议</th>
                  </tr>
                </thead>
                <tbody>
                  {fleet.map((f) => (
                    <tr key={f.id} className={`border-t border-[#F1F5F9] ${Number.isFinite(f.p) && f.p >= threshold ? "bg-[#FFF7ED]" : ""}`}>
                      <td className="px-1 py-1">{f.id}</td>
                      <td className="px-1 py-1 text-right">{f.time} h</td>
                      <td className="px-1 py-1 text-right font-semibold">{Number.isFinite(f.p) ? fmtPercent(f.p, 1) : "无法估计"}</td>
                      <td className="px-1 py-1">{!Number.isFinite(f.p) ? "—" : f.p >= threshold ? <span className="font-semibold text-[#B45309]">预防性维护</span> : "继续运行"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-2">
              <ActionButton onClick={exportForecast}>
                <Download className="h-4 w-4" />
                导出预测结果 CSV
              </ActionButton>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">⑤ 贝叶斯故障率：把厂家经验与本厂数据结合（接第 96 课）</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <LabeledNum label="先验：相当于见过的故障数 α" value={priorShape} onCommit={setPriorShape} step={0.5} min={0.01} />
          <LabeledNum label="先验：相当于累计运行小时 β" value={priorRate} onCommit={setPriorRate} step={500} min={1} />
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
          <ChartBox title="故障率 λ（每千小时）的先验与后验分布" note="后验 Gamma(α + d, β + Σt)：数据越多，后验越窄，越靠近数据本身的估计 d/Σt。">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={gammaCurve} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="x" type="number" domain={[0, "dataMax"]} tick={AXIS_TICK} tickFormatter={(v: number) => fmtNum(v, 2)} label={{ value: "λ（次/千小时）", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip formatter={(v) => fmtNum(Number(v), 3)} labelFormatter={(l) => `λ = ${fmtNum(Number(l), 3)} /千小时`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line dataKey="prior" name="先验（厂家经验）" stroke={COLORS.slate} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
                <Line dataKey="post" name="后验（经验 + 本厂数据）" stroke={COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
                {ex.ok ? <ReferenceLine x={ex.rate * 1000} stroke={COLORS.orange} strokeDasharray="3 3" /> : null}
              </LineChart>
            </ResponsiveContainer>
          </ChartBox>
          <div className="space-y-2">
            <StatCard label="先验平均故障率 α/β" value={`${fmtNum(post.priorMean * 1000, 3)} /千小时`} />
            <StatCard label="后验平均 (α+d)/(β+Σt)" value={`${fmtNum(post.mean * 1000, 3)} /千小时`} tone="blue" hint={`= (${fmtNum(priorShape, 2)} + ${km.events}) / (${fmtNum(priorRate, 0)} + ${Math.round(ex.exposure)})`} />
            <StatCard label="90% 可信区间" value={`${fmtNum(post.lower * 1000, 3)} ～ ${fmtNum(post.upper * 1000, 3)}`} tone="green" hint="真实故障率有 90% 的后验概率落在这个范围" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Notice tone="blue">预测的是概率，不是确定结论：“未来 200 小时故障概率 35%”意味着类似状态的 100 台设备中，大约 35 台会在这段时间内故障。</Notice>
        <Notice tone="orange">模型外推有风险：Kaplan–Meier 不能超出最长观察时间；参数模型虽然能外推，但只在模型假设成立时可靠。设备之间如果共享环境（同一批次、同一车间），独立性假设会低估“多台同时故障”的概率。</Notice>
      </div>
    </div>
  );
}
