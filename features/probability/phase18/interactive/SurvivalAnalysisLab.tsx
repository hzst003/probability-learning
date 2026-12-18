"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { BlockMath } from "react-katex";
import { Download, Factory, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { LabeledNum, NumInput } from "../../phase17/components/NumInput";
import { KMChart } from "../components/KMChart";
import { ErrorList, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../components/LabKit";
import { SAMPLE_RECORDS, kaplanMeier, parseCsv, simulateMachines, survivalAt, toCsv, validateRecords, type SurvivalRecord } from "../utils/survival-analysis";

const survivalText = (v: number | null) => (v === null ? "无法估计（超出最长观察时间）" : fmtNum(v, 4));

/** 第 95 课：设备寿命分析实验室 */
export function SurvivalAnalysisLab() {
  const [records, setRecords] = useState<SurvivalRecord[]>(() => SAMPLE_RECORDS.map((r) => ({ ...r })));
  const [csvText, setCsvText] = useState(() => toCsv(SAMPLE_RECORDS));
  const [csvMsg, setCsvMsg] = useState<{ ok: boolean; text: string[] } | null>(null);
  const [queryTime, setQueryTime] = useState(100);
  const [speed, setSpeed] = useState(1);
  const nextId = useRef(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const errors = validateRecords(records);
  const km = kaplanMeier(records);
  const play = usePlayback(km.rows.length, SPEEDS[speed].seconds);
  const revealCount = Math.floor(play.position);
  const revealTime = play.finished ? Infinity : revealCount > 0 ? km.rows[revealCount - 1].time : 0;
  const activeRow = play.finished ? -1 : revealCount - 1;

  const update = (idx: number, patch: Partial<SurvivalRecord>) => setRecords((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  const remove = (idx: number) => setRecords((prev) => prev.filter((_, i) => i !== idx));
  const add = () => {
    const id = `N${nextId.current}`;
    nextId.current += 1;
    const last = records[records.length - 1];
    setRecords((prev) => [...prev, { id, time: last ? last.time + 50 : 100, event: true }]);
  };
  const importCsv = (text: string) => {
    const res = parseCsv(text);
    if (res.records.length === 0) {
      setCsvMsg({ ok: false, text: ["没有识别到有效数据行。", ...res.errors] });
      return;
    }
    setRecords(res.records);
    setCsvMsg({ ok: res.errors.length === 0, text: [`已导入 ${res.records.length} 台设备。`, ...res.errors.map((e) => `已跳过：${e}`)] });
  };
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      setCsvText(text);
      importCsv(text);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const s100 = survivalAt(km, 100);
  const s500 = survivalAt(km, 500);
  const sQ = survivalAt(km, queryTime);
  const lastStep = km.steps[km.steps.length - 1];
  const sorted = records.map((r, idx) => ({ r, idx })).sort((a, b) => a.r.time - b.r.time || Number(b.r.event) - Number(a.r.event));

  const eventRows = km.rows.filter((r) => r.events > 0);
  const productTex =
    eventRows.length > 0 && eventRows.length <= 8
      ? `\\hat S(${eventRows[eventRows.length - 1].time})=${eventRows.map((r) => `\\left(1-\\frac{${r.events}}{${r.atRisk}}\\right)`).join("\\times")}=${fmtNum(eventRows[eventRows.length - 1].survival, 4)}`
      : null;

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <ActionButton onClick={add}>
          <Plus className="h-4 w-4" />
          添加设备
        </ActionButton>
        <ActionButton
          onClick={() => {
            setRecords(SAMPLE_RECORDS.map((r) => ({ ...r })));
            setCsvText(toCsv(SAMPLE_RECORDS));
            setCsvMsg(null);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复示例数据
        </ActionButton>
        <ActionButton
          onClick={() => {
            const sim = simulateMachines(100, 1.5, 600, 500, createRng(randomSeed()));
            setRecords(sim);
            setCsvText(toCsv(sim));
            setCsvMsg({ ok: true, text: ["已生成 100 台机器的模拟数据：真实寿命服从威布尔分布（形状 1.5，尺度 600 小时），每台机器的观察期在 150～500 小时之间，到期仍正常的记为右删失。"] });
          }}
        >
          <Factory className="h-4 w-4" />
          生成 100 台机器模拟数据
        </ActionButton>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard label="设备总数" value={km.total} />
        <StatCard label="观察到的故障" value={km.events} tone="red" />
        <StatCard label="右删失" value={km.censored} tone="orange" />
        <StatCard label="中位生存时间" value={km.median !== null ? `${km.median} 小时` : "无法估计"} tone="blue" hint={km.median !== null ? "Ŝ(t) ≤ 0.5 的最早时刻" : `Ŝ 最低只降到 ${fmtNum(lastStep.survival, 3)}，未到 0.5`} />
        <StatCard label="Ŝ(100)：运行 100 小时仍正常" value={s100 === null ? "无法估计" : fmtPercent(s100)} tone="green" />
        <StatCard label="Ŝ(500)" value={s500 === null ? "无法估计" : fmtPercent(s500)} hint={s500 === null ? `最长观察只有 ${km.maxTime} 小时` : undefined} />
      </div>

      <ErrorList errors={errors} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">Kaplan–Meier 阶梯生存曲线</p>
          <PlaybackBar running={play.running} finished={play.finished} onStart={play.start} onPause={play.pause} onRestart={play.restart} speed={speed} onSpeed={setSpeed} startLabel="逐步绘制" />
          {km.total > 0 ? (
            <KMChart km={km} records={records} revealTime={revealTime} queryTime={queryTime} />
          ) : (
            <Notice tone="orange">请至少添加一台设备。</Notice>
          )}
          <p className="text-xs leading-6 text-[#64748B]">
            蓝色阶梯：Ŝ(t)；红点：观察到故障（曲线在此下降）；橙色“+”：右删失（曲线不下降，但之后的风险集少了一台）；紫色虚线：中位生存时间；绿色虚线：你查询的时间点。
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Notice tone="blue">曲线下降：表示在这个时刻观察到了故障事件，下降幅度 = 当前生存概率 × d/n。</Notice>
            <Notice tone="green">曲线保持水平：这段时间内没有新的故障事件（删失也不会让曲线下降）。</Notice>
          </div>
          {lastStep.survival > 0 && km.total > 0 ? (
            <Notice tone="orange">
              曲线最终停在 {fmtNum(lastStep.survival, 4)} 而没有降到 0：最后的观察是删失，我们不知道剩下的机器何时故障，因此无法给出完整寿命{km.median === null ? "，也无法估计中位生存时间" : ""}；超过 {km.maxTime} 小时的生存概率无法估计。
            </Notice>
          ) : null}
        </div>

        <div className="space-y-3">
          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <LabeledNum label="查询某个时间点的生存率" unit="小时" value={queryTime} onCommit={setQueryTime} step={10} min={0} />
            <p className="text-sm text-[#334155]">
              Ŝ({fmtNum(queryTime, 1)}) = <b className="text-[#16A34A]">{survivalText(sQ)}</b>
            </p>
            <p className="text-xs leading-5 text-[#64748B]">
              含义：机器运行超过 {fmtNum(queryTime, 1)} 小时仍未故障的估计概率{sQ !== null ? `约为 ${fmtPercent(sQ)}` : ""}。
            </p>
          </div>
          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="text-sm font-semibold text-[#0F172A]">导入 CSV</p>
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={6}
              spellCheck={false}
              aria-label="CSV 数据"
              className="w-full resize-y rounded-lg border border-[#CBD5E1] px-2 py-1 font-mono text-xs leading-5 outline-none focus:border-[#2563EB]"
            />
            <p className="text-xs text-[#64748B]">格式：编号,时间,是否故障（1/0 或 是/否），第一行可以是表头。</p>
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => importCsv(csvText)}>
                <Upload className="h-4 w-4" />
                导入文本
              </ActionButton>
              <ActionButton onClick={() => fileRef.current?.click()}>选择 CSV 文件</ActionButton>
              <ActionButton onClick={() => setCsvText(toCsv(records))}>
                <Download className="h-4 w-4" />
                导出当前数据
              </ActionButton>
              <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={onFile} />
            </div>
            {csvMsg ? (
              <div className={`rounded-lg border px-2 py-1 text-xs leading-5 ${csvMsg.ok ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]" : "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]"}`}>
                {csvMsg.text.slice(0, 6).map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">Kaplan–Meier 计算表（按时间排序；同一时刻删失的设备仍计入该时刻风险集）</p>
        <table className="w-full min-w-[640px] text-xs tabular-nums">
          <thead className="bg-[#F8FAFC] text-[#64748B]">
            <tr>
              <th className="px-2 py-1 text-right">时间 tᵢ</th>
              <th className="px-2 py-1 text-right">风险集 nᵢ</th>
              <th className="px-2 py-1 text-right">故障 dᵢ</th>
              <th className="px-2 py-1 text-right">删失 cᵢ</th>
              <th className="px-2 py-1 text-right">条件生存比例 1 − dᵢ/nᵢ</th>
              <th className="px-2 py-1 text-right">Ŝ(tᵢ)</th>
              <th className="px-2 py-1 text-left">说明</th>
            </tr>
          </thead>
          <tbody>
            {km.rows.map((r, i) => {
              const prevS = i === 0 ? 1 : km.rows[i - 1].survival;
              const hidden = !play.finished && i >= revealCount;
              return (
                <tr key={r.time} className={`border-t border-[#F1F5F9] ${i === activeRow ? "bg-[#EFF6FF]" : ""} ${hidden ? "opacity-30" : ""}`}>
                  <td className="px-2 py-1 text-right">{r.time}</td>
                  <td className="px-2 py-1 text-right">{r.atRisk}</td>
                  <td className={`px-2 py-1 text-right ${r.events ? "font-semibold text-[#DC2626]" : ""}`}>{r.events}</td>
                  <td className={`px-2 py-1 text-right ${r.censored ? "text-[#B45309]" : ""}`}>{r.censored}</td>
                  <td className="px-2 py-1 text-right">{r.events ? `1 − ${r.events}/${r.atRisk} = ${fmtNum(r.factor, 4)}` : "1（无故障）"}</td>
                  <td className="px-2 py-1 text-right font-semibold">{fmtNum(r.survival, 4)}</td>
                  <td className="px-2 py-1 text-left text-[#64748B]">
                    {r.events ? `${fmtNum(prevS, 4)} × ${fmtNum(r.factor, 4)}，曲线下降` : "只有删失，曲线不变；下一时刻风险集减少"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {productTex ? (
          <div className="mt-2 overflow-x-auto rounded-lg bg-[#F8FAFC] px-2 text-sm">
            <BlockMath math={productTex} />
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">设备数据（可直接修改）</p>
        <div className="max-h-[360px] overflow-y-auto">
          <table className="w-full min-w-[520px] text-xs tabular-nums">
            <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-2 py-1 text-left">设备编号</th>
                <th className="px-2 py-1">观察时间（小时）</th>
                <th className="px-2 py-1">是否发生故障</th>
                <th className="px-2 py-1">是否右删失</th>
                <th className="px-2 py-1">操作</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ r, idx }) => (
                <tr key={`${r.id}-${idx}`} className="border-t border-[#F1F5F9]">
                  <td className="px-2 py-1">
                    <input
                      value={r.id}
                      onChange={(e) => update(idx, { id: e.target.value })}
                      aria-label="设备编号"
                      className="w-20 rounded-md border border-[#CBD5E1] px-2 py-1 text-xs outline-none focus:border-[#2563EB]"
                    />
                  </td>
                  <td className="px-2 py-1">
                    <NumInput label={`${r.id} 观察时间`} value={r.time} onCommit={(v) => update(idx, { time: v })} step={10} min={0.001} className="text-xs" />
                  </td>
                  <td className="px-2 py-1 text-center">
                    <button
                      type="button"
                      onClick={() => update(idx, { event: !r.event })}
                      className={`rounded-md border px-2 py-1 text-xs font-semibold ${r.event ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]" : "border-[#E2E8F0] bg-white text-[#475569]"}`}
                    >
                      {r.event ? "是（故障）" : "否"}
                    </button>
                  </td>
                  <td className="px-2 py-1 text-center">{r.event ? <span className="text-[#94A3B8]">否</span> : <span className="font-semibold text-[#B45309]">是：至少运行了 {r.time} 小时</span>}</td>
                  <td className="px-2 py-1 text-center">
                    <button type="button" onClick={() => remove(idx)} aria-label={`删除 ${r.id}`} className="rounded-md p-1 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs leading-6 text-[#64748B]">点击“是否发生故障”按钮可在“故障 / 删失”之间切换。右删失的观察时间不是真正的寿命，只说明寿命大于这个时间。</p>
      </div>
    </div>
  );
}
