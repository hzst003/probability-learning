"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Scale } from "lucide-react";
import { CellInput } from "../../phase09/components/CellInput";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { CompareBars } from "../charts/CompareBars";
import { JointHeatmap } from "../charts/JointHeatmap";
import {
  type ConditionAxis,
  FAULT_TABLE,
  type JointTable,
  ZERO_CONDITION_MESSAGE,
  calculateConditionalDistribution,
  cloneTable,
  fmtP,
  fmtPct,
  normalizeJoint,
  validateJointDistribution,
} from "../utils/joint";

interface Preset {
  id: string;
  label: string;
  table: JointTable;
}

const PRESETS: Preset[] = [
  { id: "fault", label: "设备故障（2×2）", table: FAULT_TABLE },
  {
    id: "sales",
    label: "销量（3×3）",
    table: {
      xs: [5, 10, 15],
      ys: [10, 20, 30],
      p: [
        [0.1, 0.05, 0.05],
        [0.05, 0.25, 0.1],
        [0.02, 0.08, 0.3],
      ],
    },
  },
  {
    id: "zero",
    label: "有概率为 0 的条件",
    table: {
      xs: [0, 1],
      ys: [0, 1],
      p: [
        [0.8, 0.2],
        [0, 0],
      ],
    },
  },
];

/** 第 55 课：条件概率分析器 */
export function ConditionalLab() {
  const [presetId, setPresetId] = useState("fault");
  const [table, setTable] = useState<JointTable>(() => cloneTable(FAULT_TABLE));
  const [given, setGiven] = useState<ConditionAxis>("X");
  const [index, setIndex] = useState(0);

  const validation = useMemo(() => validateJointDistribution(table), [table]);
  const givenValues = given === "X" ? table.xs : table.ys;
  const safeIndex = Math.min(index, givenValues.length - 1);
  const result = useMemo(() => calculateConditionalDistribution(table, given, safeIndex), [table, given, safeIndex]);

  const other: ConditionAxis = given === "X" ? "Y" : "X";
  const givenValue = givenValues[safeIndex];

  function loadPreset(id: string) {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) {
      return;
    }
    setPresetId(id);
    setTable(cloneTable(preset.table));
    setIndex(id === "zero" ? 1 : 0);
    setGiven("X");
  }

  function setCell(i: number, j: number, value: number) {
    setTable((prev) => {
      const next = cloneTable(prev);
      next.p[i][j] = value;
      return next;
    });
  }

  const formulaTitle = given === "X" ? `P(Y=y | X=${givenValue})` : `P(X=x | Y=${givenValue})`;
  const barsData = result.entries.map((e) => ({
    name: `${other}=${e.value}`,
    a: result.ok ? e.conditional : 0,
    b: e.marginal,
  }));

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#0F172A]">选择数据：</span>
          {PRESETS.map((p) => (
            <Chip key={p.id} active={presetId === p.id} onClick={() => loadPreset(p.id)}>
              {p.label}
            </Chip>
          ))}
        </div>

        <p className="text-sm font-semibold text-[#0F172A]">修改联合概率 P(X=x, Y=y)（可直接输入）</p>
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1 text-center text-sm">
            <thead>
              <tr>
                <th className="rounded-md bg-[#F1F5F9] px-2 py-1.5 text-xs text-[#475569]">X \ Y</th>
                {table.ys.map((y, j) => (
                  <th key={j} className="rounded-md bg-[#EFF6FF] px-2 py-1.5 text-xs font-semibold text-[#1D4ED8]">
                    Y={y}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.xs.map((x, i) => (
                <tr key={i}>
                  <th className="rounded-md bg-[#EFF6FF] px-2 py-1.5 text-xs font-semibold text-[#1D4ED8]">X={x}</th>
                  {table.ys.map((y, j) => (
                    <td key={j}>
                      <CellInput value={table.p[i][j]} min={0} max={1} ariaLabel={`P(X=${x}, Y=${y})`} onCommit={(v) => setCell(i, j, v)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setTable((prev) => normalizeJoint(prev))}>
            <Scale className="h-4 w-4" />
            按比例归一化（总和变为 1）
          </ActionButton>
          <ActionButton onClick={() => loadPreset(presetId)}>
            <RotateCcw className="h-4 w-4" />
            恢复这组数据
          </ActionButton>
        </div>
        {validation.ok ? (
          <Notice tone="green">校验通过：所有联合概率之和 = {fmtP(validation.sum)}。</Notice>
        ) : (
          <div className="space-y-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm leading-7 text-[#991B1B]" role="alert">
            {validation.issues.map((issue) => (
              <p key={issue}>{issue}</p>
            ))}
            <p>条件概率是“联合概率 ÷ 条件事件概率”，两者都来自这张表；但只有总和为 1 时它才是合法的联合分布。</p>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#0F172A]">已知：</span>
          {(["X", "Y"] as const).map((axis) => (
            <Chip
              key={axis}
              active={given === axis}
              onClick={() => {
                setGiven(axis);
                setIndex(0);
              }}
            >
              已知 {axis}
            </Chip>
          ))}
          <span className="text-sm text-[#475569]">取值：</span>
          {givenValues.map((v, k) => (
            <Chip key={k} active={safeIndex === k} onClick={() => setIndex(k)}>
              {given}={v}
            </Chip>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label={`条件事件概率 P(${given}=${givenValue})`}
            value={fmtP(result.conditionProbability)}
            tone={result.ok ? "green" : "red"}
            hint={`第 ${safeIndex + 1} ${given === "X" ? "行" : "列"}所有联合概率之和（分母）`}
          />
          <StatCard label="当前条件" value={`${given} = ${givenValue}`} tone="blue" />
          <StatCard label={`要求的条件分布`} value={formulaTitle} tone="blue" />
        </div>

        {!result.ok ? (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-3 text-sm font-semibold leading-7 text-[#991B1B]" role="alert">
            {ZERO_CONDITION_MESSAGE}
            <p className="mt-1 font-normal">分母 P({given}={givenValue}) = {fmtP(result.conditionProbability)}。除以 0 没有意义，所以这里不计算条件概率。请选择其他取值，或修改表里的概率。</p>
          </div>
        ) : null}

        <div className="overflow-x-auto rounded-lg border border-[#BBF7D0]">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="bg-[#DCFCE7] text-[#166534]">
                <th className="px-2 py-1.5">{other} 的取值</th>
                <th className="px-2 py-1.5">联合概率（分子）</th>
                <th className="px-2 py-1.5">条件概率 = 联合 ÷ {fmtP(result.conditionProbability)}</th>
                <th className="px-2 py-1.5">边缘概率 P({other}=…)（不附加条件）</th>
              </tr>
            </thead>
            <tbody>
              {result.entries.map((e, k) => (
                <tr key={k} className={k % 2 ? "bg-[#F8FAFC]" : ""}>
                  <td className="px-2 py-1.5">
                    {other}={e.value}
                  </td>
                  <td className="px-2 py-1.5 tabular-nums">
                    P({given === "X" ? `X=${givenValue},Y=${e.value}` : `X=${e.value},Y=${givenValue}`}) = {fmtP(e.joint)}
                  </td>
                  <td className="px-2 py-1.5 font-semibold tabular-nums text-[#166534]">
                    {result.ok
                      ? `${fmtP(e.joint)} ÷ ${fmtP(result.conditionProbability)} = ${fmtP(e.conditional)}（${fmtPct(e.conditional)}）`
                      : "无法计算"}
                  </td>
                  <td className="px-2 py-1.5 tabular-nums text-[#1D4ED8]">{fmtP(e.marginal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {result.ok ? (
          <p className="text-xs text-[#64748B]">
            条件分布的概率之和 = {result.entries.map((e) => fmtP(e.conditional)).join(" + ")} ={" "}
            {fmtP(result.entries.reduce((s, e) => s + e.conditional, 0))}（条件分布自己也是一个合法的分布，总和为 1）。
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 1：联合分布热力图（绿色 = 已知条件的{given === "X" ? "行" : "列"}）</h4>
          <JointHeatmap
            table={table}
            highlightRow={given === "X" ? safeIndex : null}
            highlightCol={given === "Y" ? safeIndex : null}
            showSums
            ariaLabel="联合分布热力图，高亮已知条件所在行或列"
          />
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 2：条件分布 {formulaTitle}</h4>
          <CompareBars
            data={barsData.map((d) => ({ name: d.name, a: d.a }))}
            aName={formulaTitle}
            aColor="#16A34A"
            xTitle={`${other} 的取值`}
            yTitle="条件概率"
            ariaLabel="选中条件后的条件分布柱状图"
          />
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 3：条件分布与边缘分布对比</h4>
          <CompareBars
            data={barsData}
            aName={`条件：${formulaTitle}`}
            bName={`边缘：P(${other}=…)`}
            aColor="#16A34A"
            bColor="#2563EB"
            xTitle={`${other} 的取值`}
            ariaLabel="条件分布与边缘分布对比柱状图"
          />
        </div>
      </div>
    </div>
  );
}
