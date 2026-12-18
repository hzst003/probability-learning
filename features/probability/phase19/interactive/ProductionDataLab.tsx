"use client";

import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, ErrorBar, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, FileText, RotateCcw, Shuffle, Upload } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { randomSeed } from "../../phase14/utils/random";
import { LabeledNum } from "../../phase17/components/NumInput";
import { poissonPmf } from "../../phase18/utils/poisson-process";
import { AXIS_TICK, COLORS, ChartBox, fmtNum, fmtPercent } from "../../phase18/components/LabKit";
import { PercentField } from "../components/PercentField";
import { downloadText, readFileText, toCsvText } from "../utils/csv";
import { entropy, frequencies } from "../utils/information-entropy";
import {
  RECORD_HEADERS,
  SUMMARY_HEADERS,
  betaPdf,
  binomialDispersion,
  conditionalHighDefect,
  defectForecast,
  groupStats,
  groupStatsToRows,
  parseProductionCsv,
  poissonCheck,
  poissonTail,
  probGreater,
  recordsToRows,
  sampleProductionData,
  type GroupKey,
  type ProductionRecord,
} from "../utils/production-data";

const SAMPLE = sampleProductionData();

const GROUP_LABEL: Record<"none" | GroupKey, string> = { none: "整体", line: "按生产线", shift: "按班次" };

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-xs text-white">{n}</span>
        {title}
      </p>
      {children}
    </div>
  );
}

/** 第 100 课：真实生产数据概率分析实验室 */
export function ProductionDataLab() {
  const [records, setRecords] = useState<ProductionRecord[]>(SAMPLE);
  const [source, setSource] = useState("示例数据（模拟生成：A、B 两条线 × 白班、夜班 × 60 天）");
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [csvText, setCsvText] = useState("");
  const [group, setGroup] = useState<"none" | GroupKey>("line");
  const [highThreshold, setHighThreshold] = useState(0.025);
  const [futureShifts, setFutureShifts] = useState(120);
  const [unitsPerShift, setUnitsPerShift] = useState(500);
  const [k, setK] = useState(2);
  const fileRef = useRef<HTMLInputElement>(null);

  const overall = groupStats(records, null)[0];
  const stats = group === "none" ? groupStats(records, null) : groupStats(records, group);
  const lines = groupStats(records, "line");
  const shifts = groupStats(records, "shift");
  const cond = conditionalHighDefect(records, highThreshold);
  const pc = poissonCheck(records.map((r) => r.failures));
  const binDisp = binomialDispersion(records);

  const [ga, gb] = [lines[0], lines[1]];
  const pGreater = useMemo(() => {
    const [a, b] = groupStats(records, "line");
    return a && b ? probGreater(a, b, 20000, 100) : Number.NaN;
  }, [records]);

  const daily = useMemo(() => {
    const m = new Map<string, { out: number; def: number }>();
    records.forEach((r) => {
      const v = m.get(r.date) ?? { out: 0, def: 0 };
      v.out += r.output;
      v.def += r.defects;
      m.set(r.date, v);
    });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, v]) => ({ date: date.slice(5), rate: v.def / v.out }));
  }, [records]);

  const betaCurve = useMemo(() => {
    const [ga, gb] = groupStats(records, "line");
    if (!ga || !gb) return [];
    const lo = Math.max(0, Math.min(ga.defect.lower, gb.defect.lower) * 0.8);
    const hi = Math.min(1, Math.max(ga.defect.upper, gb.defect.upper) * 1.2);
    return Array.from({ length: 121 }, (_, i) => {
      const x = lo + ((hi - lo) * i) / 120;
      return { x: x * 100, a: betaPdf(x, 1 + ga.defects, 1 + ga.output - ga.defects) / 100, b: betaPdf(x, 1 + gb.defects, 1 + gb.output - gb.defects) / 100 };
    });
  }, [records]);

  const entropyRows = shifts.map((g) => {
    const counts = [0, 0, 0, 0];
    records.filter((r) => r.shift === g.key).forEach((r) => (counts[Math.min(3, r.failures)] += 1));
    const f = frequencies(counts);
    return { key: g.key, f, h: entropy(f) };
  });

  const futureUnits = futureShifts * unitsPerShift;
  const forecast = defectForecast(overall?.defect.p ?? Number.NaN, overall?.output ?? 1, futureUnits);
  const lambdaShift = overall ? overall.failureRate : Number.NaN;
  const pAtLeastK = poissonTail(k, lambdaShift);
  const expFailuresFuture = lambdaShift * futureShifts;

  const load = (recs: ProductionRecord[], label: string, errs: string[] = []) => {
    setRecords(recs);
    setSource(label);
    setImportErrors(errs);
  };
  const importCsv = (text: string, label: string) => {
    const res = parseProductionCsv(text);
    if (res.records.length === 0) {
      setImportErrors(["没有识别到有效数据行。", ...res.errors]);
      return;
    }
    load(res.records, label, res.errors);
  };
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await readFileText(file);
    setCsvText(text.slice(0, 4000));
    importCsv(text, `本地文件：${file.name}`);
  };

  const conclusions: string[] = [];
  if (overall) {
    conclusions.push(`共 ${records.length} 条有效记录、产量 ${overall.output.toLocaleString()} 件、不良 ${overall.defects} 件，整体不良率 ${fmtPercent(overall.defect.p, 2)}（95% 区间 ${fmtPercent(overall.defect.lower, 2)}～${fmtPercent(overall.defect.upper, 2)}）。`);
  }
  if (ga && gb) {
    const worse = pGreater > 0.5 ? gb : ga;
    const better = pGreater > 0.5 ? ga : gb;
    const pw = pGreater > 0.5 ? pGreater : 1 - pGreater;
    conclusions.push(`${worse.key}不良率 ${fmtPercent(worse.defect.p, 2)}，${better.key} ${fmtPercent(better.defect.p, 2)}；在均匀先验下，${worse.key}真实不良率更高的后验概率为 ${fmtPercent(pw, 1)}${pw > 0.95 ? "，证据较强，建议优先排查该线。" : "，证据还不够强，需要更多数据。"}`);
  }
  if (Number.isFinite(cond.pHighGivenF) && Number.isFinite(cond.pHighGivenNoF)) {
    conclusions.push(`有故障的班次中高不良（> ${fmtPercent(highThreshold, 1)}）比例 ${fmtPercent(cond.pHighGivenF, 1)}，无故障班次 ${fmtPercent(cond.pHighGivenNoF, 1)}${cond.pHighGivenF > cond.pHighGivenNoF * 1.2 ? "：故障与高不良明显相关（相关不等于因果，需结合工艺分析）。" : "：两者差别不大。"}`);
  }
  if (shifts.length >= 2) {
    const [s1, s2] = [...shifts].sort((a, b) => b.failureRate - a.failureRate);
    conclusions.push(`${s1.key}平均每班故障 ${fmtNum(s1.failureRate, 3)} 次，${s2.key} ${fmtNum(s2.failureRate, 3)} 次。`);
  }
  if (Number.isFinite(pc.dispersion)) {
    conclusions.push(`每班故障次数：均值 ${fmtNum(pc.mean, 3)}、方差 ${fmtNum(pc.variance, 3)}，离散指数 ${fmtNum(pc.dispersion, 2)}${Math.abs(pc.dispersion - 1) < 0.3 ? "，接近 1，整体上可以用泊松分布近似。" : pc.dispersion > 1 ? "，明显大于 1：不同班次的故障率并不相同（例如白班、夜班差异），整体套用一个泊松分布会低估波动。" : "，小于 1，波动比泊松更小。"}`);
  }
  if (Number.isFinite(binDisp)) {
    conclusions.push(`不良数的二项离散度 ${fmtNum(binDisp, 2)}${binDisp > 1.5 ? "：明显大于 1，说明不同记录的不良率并不相同，应分组（线别、班次、是否故障）分析。" : "：接近 1，可以认为各记录的不良率基本一致。"}`);
  }
  conclusions.push(`按整体不良率预测：未来 ${futureShifts} 个班次（${futureUnits.toLocaleString()} 件）预计不良 ${fmtNum(forecast.mean, 0)} 件，95% 大致范围 ${fmtNum(forecast.lower, 0)}～${fmtNum(forecast.upper, 0)} 件；预计设备故障 ${fmtNum(expFailuresFuture, 1)} 次，单个班次出现 ≥ ${k} 次故障的概率约 ${fmtPercent(pAtLeastK, 2)}。`);

  const exportReport = () => {
    const text = [`# 生产数据概率分析报告`, ``, `数据来源：${source}`, ``, ...conclusions.map((c, i) => `${i + 1}. ${c}`), ``, `说明：区间为 Wilson 95% 区间；贝叶斯比较使用 Beta(1,1) 先验与 20000 次蒙特卡洛抽样；预测假设未来条件与历史相同。`].join("\n");
    downloadText("生产数据概率分析报告.md", text, "text/markdown;charset=utf-8");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Step n={1} title="导入数据并检查质量">
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => load(SAMPLE, "示例数据（模拟生成：A、B 两条线 × 白班、夜班 × 60 天）")}>
            <RotateCcw className="h-4 w-4" />
            示例数据
          </ActionButton>
          <ActionButton onClick={() => load(sampleProductionData(randomSeed()), "新的模拟数据（同样的生成规则，新随机数）")}>
            <Shuffle className="h-4 w-4" />
            重新生成模拟数据
          </ActionButton>
          <ActionButton onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            选择本地 CSV 文件
          </ActionButton>
          <ActionButton onClick={() => downloadText("生产数据.csv", toCsvText(RECORD_HEADERS, recordsToRows(records)))}>
            <Download className="h-4 w-4" />
            导出当前数据（可作模板）
          </ActionButton>
          <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={onFile} />
        </div>
        <details className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2">
          <summary className="cursor-pointer text-xs text-[#475569]">粘贴 CSV 文本导入</summary>
          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={5}
            spellCheck={false}
            placeholder={"日期,生产线,班次,产量,不良数,停机小时,故障次数\n2026-09-01,A线,白班,498,7,0,0"}
            aria-label="生产数据 CSV"
            className="mt-2 w-full resize-y rounded-lg border border-[#CBD5E1] px-2 py-1 font-mono text-xs leading-5 outline-none focus:border-[#2563EB]"
          />
          <ActionButton onClick={() => importCsv(csvText, "粘贴的 CSV 文本")}>导入文本</ActionButton>
        </details>
        <p className="text-xs leading-5 text-[#64748B]">必需列：日期、生产线、产量、不良数；可选列：班次、停机小时、故障次数。表头支持中文或英文（date, line, shift, output, defects, downtime, failures）。数据只在浏览器内计算，不会上传。</p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <StatCard label="数据来源" value={<span className="text-sm">{source}</span>} />
          <StatCard label="有效记录" value={records.length} tone="green" />
          <StatCard label="被跳过的行" value={importErrors.length} tone={importErrors.length ? "red" : "slate"} />
          <StatCard label="生产线 / 班次" value={`${lines.length} / ${shifts.length}`} />
        </div>
        {importErrors.length ? (
          <Notice tone="orange">
            {importErrors.slice(0, 5).join("；")}
            {importErrors.length > 5 ? `……共 ${importErrors.length} 个问题` : ""}
          </Notice>
        ) : null}
        <div className="max-h-[200px] overflow-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full min-w-[560px] text-xs tabular-nums">
            <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
              <tr>
                {RECORD_HEADERS.map((h) => (
                  <th key={h} className="px-2 py-1 text-left">
                    {h}
                  </th>
                ))}
                <th className="px-2 py-1 text-right">不良率</th>
              </tr>
            </thead>
            <tbody>
              {records.slice(0, 40).map((r, i) => (
                <tr key={i} className="border-t border-[#F1F5F9]">
                  <td className="px-2 py-0.5">{r.date}</td>
                  <td className="px-2 py-0.5">{r.line}</td>
                  <td className="px-2 py-0.5">{r.shift}</td>
                  <td className="px-2 py-0.5">{r.output}</td>
                  <td className="px-2 py-0.5">{r.defects}</td>
                  <td className="px-2 py-0.5">{r.downtime}</td>
                  <td className="px-2 py-0.5">{r.failures}</td>
                  <td className="px-2 py-0.5 text-right">{fmtPercent(r.defects / r.output, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {records.length > 40 ? <p className="text-xs text-[#94A3B8]">仅预览前 40 条，分析使用全部 {records.length} 条。</p> : null}
      </Step>

      <Step n={2} title="描述统计与概率估计（不良率 + 95% 区间）">
        <div className="flex flex-wrap gap-2">
          {(["none", "line", "shift"] as const).map((g) => (
            <Chip key={g} active={group === g} onClick={() => setGroup(g)}>
              {GROUP_LABEL[g]}
            </Chip>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-xs tabular-nums">
            <thead className="bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-2 py-1 text-left">分组</th>
                <th className="px-2 py-1 text-right">记录数</th>
                <th className="px-2 py-1 text-right">产量 n</th>
                <th className="px-2 py-1 text-right">不良 x</th>
                <th className="px-2 py-1 text-right">不良率 p̂ = x/n</th>
                <th className="px-2 py-1 text-right">95% 区间（Wilson）</th>
                <th className="px-2 py-1 text-right">平均每班故障 λ̂</th>
                <th className="px-2 py-1 text-right">有故障班次比例</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((g) => (
                <tr key={g.key} className="border-t border-[#F1F5F9]">
                  <td className="px-2 py-1 font-semibold">{g.key}</td>
                  <td className="px-2 py-1 text-right">{g.records}</td>
                  <td className="px-2 py-1 text-right">{g.output.toLocaleString()}</td>
                  <td className="px-2 py-1 text-right">{g.defects}</td>
                  <td className="px-2 py-1 text-right font-semibold text-[#1D4ED8]">{fmtPercent(g.defect.p, 3)}</td>
                  <td className="px-2 py-1 text-right">
                    {fmtPercent(g.defect.lower, 2)} ～ {fmtPercent(g.defect.upper, 2)}
                  </td>
                  <td className="px-2 py-1 text-right">{fmtNum(g.failureRate, 3)}</td>
                  <td className="px-2 py-1 text-right">{fmtPercent(g.failureShift.p, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <ChartBox title="各组不良率与 95% 区间（%）" note="误差线 = Wilson 区间。两组区间明显不重叠，差异通常不是偶然。">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.map((g) => ({ name: g.key, p: g.defect.p * 100, err: [(g.defect.p - g.defect.lower) * 100, (g.defect.upper - g.defect.p) * 100] }))} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip formatter={(v) => (Array.isArray(v) ? "" : `${fmtNum(Number(v), 3)}%`)} />
                <Bar dataKey="p" name="不良率（%）" fill={COLORS.blue} isAnimationActive={false}>
                  <ErrorBar dataKey="err" width={8} stroke={COLORS.red} strokeWidth={1.5} direction="y" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
          <ChartBox title="每天的整体不良率（%）" note={`虚线 = 整体不良率 ${fmtPercent(overall?.defect.p ?? Number.NaN, 2)}。每天的数值围绕它随机波动。`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily.map((d) => ({ ...d, rate: d.rate * 100 }))} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={AXIS_TICK} minTickGap={24} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip formatter={(v) => `${fmtNum(Number(v), 3)}%`} />
                <ReferenceLine y={(overall?.defect.p ?? 0) * 100} stroke={COLORS.slate} strokeDasharray="4 4" />
                <Line dataKey="rate" name="不良率" stroke={COLORS.blue} strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartBox>
        </div>
      </Step>

      <Step n={3} title="条件概率：设备故障与高不良有关吗？">
        <div className="max-w-sm">
          <PercentField label="“高不良班次”的判定线（不良率高于）" value={highThreshold} onChange={setHighThreshold} min={0.005} max={0.1} step={0.001} />
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px] text-xs tabular-nums">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-2 py-1 text-left">班次数</th>
                  <th className="px-2 py-1 text-right">高不良</th>
                  <th className="px-2 py-1 text-right">非高不良</th>
                  <th className="px-2 py-1 text-right">合计</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-[#F1F5F9]">
                  <td className="px-2 py-1">有故障</td>
                  <td className="px-2 py-1 text-right font-semibold">{cond.nBoth}</td>
                  <td className="px-2 py-1 text-right">{cond.nF - cond.nBoth}</td>
                  <td className="px-2 py-1 text-right">{cond.nF}</td>
                </tr>
                <tr className="border-t border-[#F1F5F9]">
                  <td className="px-2 py-1">无故障</td>
                  <td className="px-2 py-1 text-right font-semibold">{cond.nHigh - cond.nBoth}</td>
                  <td className="px-2 py-1 text-right">{cond.nNoF - (cond.nHigh - cond.nBoth)}</td>
                  <td className="px-2 py-1 text-right">{cond.nNoF}</td>
                </tr>
                <tr className="border-t border-[#F1F5F9] text-[#64748B]">
                  <td className="px-2 py-1">合计</td>
                  <td className="px-2 py-1 text-right">{cond.nHigh}</td>
                  <td className="px-2 py-1 text-right">{cond.total - cond.nHigh}</td>
                  <td className="px-2 py-1 text-right">{cond.total}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="P(高不良 | 有故障)" value={fmtPercent(cond.pHighGivenF, 1)} tone="red" hint={`${cond.nBoth} / ${cond.nF}`} />
            <StatCard label="P(高不良 | 无故障)" value={fmtPercent(cond.pHighGivenNoF, 1)} tone="green" hint={`${cond.nHigh - cond.nBoth} / ${cond.nNoF}`} />
            <StatCard label="P(高不良)" value={fmtPercent(cond.pHigh, 1)} hint="全概率公式：两行按故障比例加权" />
            <StatCard label="P(有故障 | 高不良)" value={fmtPercent(cond.pFGivenHigh, 1)} tone="blue" hint="反过来问：看到高不良，追溯到故障的概率" />
          </div>
        </div>
      </Step>

      <Step n={4} title="分布检验：故障次数服从泊松分布吗？不良数服从同一个二项分布吗？">
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
          <ChartBox title={`每班故障次数：观察到的班次数 vs Poisson(λ̂ = ${fmtNum(pc.lambda, 3)}) 的期望班次数`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pc.rows} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="k" tick={AXIS_TICK} label={{ value: "每班故障次数", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip formatter={(v) => fmtNum(Number(v), 1)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="observed" name="观察到" fill={COLORS.blue} isAnimationActive={false} />
                <Bar dataKey="expected" name="泊松期望" fill={COLORS.orange} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
          <div className="space-y-2">
            <StatCard label="故障次数：均值 / 方差" value={`${fmtNum(pc.mean, 3)} / ${fmtNum(pc.variance, 3)}`} />
            <StatCard label="离散指数 方差/均值" value={fmtNum(pc.dispersion, 3)} tone={Math.abs(pc.dispersion - 1) < 0.3 ? "green" : "orange"} hint="泊松分布的方差 = 均值，离散指数应接近 1" />
            <StatCard label="不良数的二项离散度" value={fmtNum(binDisp, 3)} tone={binDisp < 1.5 ? "green" : "orange"} hint="所有记录不良率相同时应接近 1；明显大于 1 说明需要分组" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-xs tabular-nums">
            <thead className="bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-2 py-1 text-left">班次</th>
                <th className="px-2 py-1 text-right">0 次</th>
                <th className="px-2 py-1 text-right">1 次</th>
                <th className="px-2 py-1 text-right">2 次</th>
                <th className="px-2 py-1 text-right">≥3 次</th>
                <th className="px-2 py-1 text-right">故障次数分布的熵</th>
              </tr>
            </thead>
            <tbody>
              {entropyRows.map((r) => (
                <tr key={r.key} className="border-t border-[#F1F5F9]">
                  <td className="px-2 py-1">{r.key}</td>
                  {r.f.map((v, i) => (
                    <td key={i} className="px-2 py-1 text-right">
                      {fmtPercent(v, 1)}
                    </td>
                  ))}
                  <td className="px-2 py-1 text-right font-semibold">{fmtNum(r.h, 3)} bit</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-xs leading-5 text-[#64748B]">熵（第 97 课）衡量“这个班次会出几次故障”有多难预测；熵大不代表故障多，要和平均故障次数一起看。</p>
        </div>
      </Step>

      <Step n={5} title="贝叶斯比较：哪条生产线的真实不良率更高？">
        {ga && gb ? (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
            <ChartBox title={`真实不良率的后验分布：${ga.key} vs ${gb.key}（Beta(1,1) 均匀先验）`} note="曲线越窄，说明数据越多、对真实不良率越有把握。两条曲线几乎不重叠时，差异很可靠。">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={betaCurve} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="x" type="number" domain={["dataMin", "dataMax"]} tick={AXIS_TICK} tickFormatter={(v: number) => `${fmtNum(v, 2)}%`} />
                  <YAxis tick={AXIS_TICK} />
                  <Tooltip formatter={(v) => fmtNum(Number(v), 3)} labelFormatter={(l) => `不良率 ${fmtNum(Number(l), 3)}%`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line dataKey="a" name={ga.key} stroke={COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line dataKey="b" name={gb.key} stroke={COLORS.red} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartBox>
            <div className="space-y-2">
              <StatCard label={`${ga.key} 后验`} value={`Beta(${1 + ga.defects}, ${1 + ga.output - ga.defects})`} hint={`后验均值 ${fmtPercent((1 + ga.defects) / (2 + ga.output), 3)}`} />
              <StatCard label={`${gb.key} 后验`} value={`Beta(${1 + gb.defects}, ${1 + gb.output - gb.defects})`} hint={`后验均值 ${fmtPercent((1 + gb.defects) / (2 + gb.output), 3)}`} />
              <StatCard label={`P(${gb.key} 不良率 > ${ga.key})`} value={fmtPercent(pGreater, 2)} tone="blue" hint="20000 次后验抽样中，B 的抽样值更大的比例" />
              {lines.length > 2 ? <Notice tone="orange">数据中有 {lines.length} 条生产线，这里只比较前两条。</Notice> : null}
            </div>
          </div>
        ) : (
          <Notice tone="orange">至少需要两条生产线的数据才能比较。</Notice>
        )}
      </Step>

      <Step n={6} title="风险预测：未来会怎样？">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <LabeledNum label="未来班次数" value={futureShifts} onCommit={(v) => setFutureShifts(Math.round(v))} step={10} min={1} />
          <LabeledNum label="每班计划产量" unit="件" value={unitsPerShift} onCommit={(v) => setUnitsPerShift(Math.round(v))} step={50} min={1} />
          <LabeledNum label="关注：一个班次故障 ≥ k 次" value={k} onCommit={(v) => setK(Math.round(v))} step={1} min={1} max={20} />
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <StatCard label="预计不良品数" value={fmtNum(forecast.mean, 0)} tone="red" hint={`= ${futureUnits.toLocaleString()} × ${fmtPercent(overall?.defect.p ?? Number.NaN, 3)}`} />
          <StatCard label="95% 大致范围" value={`${fmtNum(forecast.lower, 0)} ～ ${fmtNum(forecast.upper, 0)}`} hint="同时考虑随机波动和 p̂ 的估计误差（正态近似）" />
          <StatCard label="预计设备故障次数" value={fmtNum(expFailuresFuture, 1)} tone="orange" hint={`= ${futureShifts} × λ̂ ${fmtNum(lambdaShift, 3)}`} />
          <StatCard label={`P(某个班次故障 ≥ ${k} 次)`} value={fmtPercent(pAtLeastK, 2)} tone="blue" hint={`泊松：1 − Σ_{i<${k}} P(X = i)，其中 P(X=0) = ${fmtNum(poissonPmf(0, lambdaShift), 4)}`} />
        </div>
      </Step>

      <Step n={7} title="自动生成的分析结论">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-7 text-[#334155]">
          {conclusions.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <ActionButton variant="primary" onClick={exportReport}>
            <FileText className="h-4 w-4" />
            下载分析报告（Markdown）
          </ActionButton>
          <ActionButton onClick={() => downloadText("分组统计.csv", toCsvText(SUMMARY_HEADERS, groupStatsToRows([...groupStats(records, null), ...lines, ...shifts])))}>
            <Download className="h-4 w-4" />
            导出分组统计 CSV
          </ActionButton>
        </div>
        <Notice tone="orange">所有结论都依赖“未来与过去条件相同”和“记录之间相互独立”的假设；样本中观察到的相关关系不能直接当作因果关系。</Notice>
      </Step>
    </div>
  );
}
