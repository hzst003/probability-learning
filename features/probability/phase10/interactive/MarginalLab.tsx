"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, RotateCcw, Scale } from "lucide-react";
import { CellInput } from "../../phase09/components/CellInput";
import { ActionButton, Notice } from "../../phase05/interactive/ui";
import { CompareBars } from "../charts/CompareBars";
import { JointHeatmap } from "../charts/JointHeatmap";
import {
  FAULT_TABLE,
  type JointTable,
  calculateMarginalDistributionX,
  calculateMarginalDistributionY,
  cloneTable,
  fmtP,
  normalizeJoint,
  sumExpression,
  tableTotal,
  validateJointDistribution,
} from "../utils/joint";

const MAX_VALUES = 6;

type Focus = { kind: "row" | "col"; index: number } | null;

/** 第 54 课：联合分布边缘化实验室 */
export function MarginalLab() {
  const [table, setTable] = useState<JointTable>(() => cloneTable(FAULT_TABLE));
  const [focus, setFocus] = useState<Focus>({ kind: "row", index: 0 });

  const validation = useMemo(() => validateJointDistribution(table), [table]);
  const marginX = useMemo(() => calculateMarginalDistributionX(table), [table]);
  const marginY = useMemo(() => calculateMarginalDistributionY(table), [table]);
  const total = tableTotal(table);

  function setCell(i: number, j: number, value: number) {
    setTable((prev) => {
      const next = cloneTable(prev);
      next.p[i][j] = value;
      return next;
    });
  }

  function addX() {
    setTable((prev) => {
      if (prev.xs.length >= MAX_VALUES) {
        return prev;
      }
      const next = cloneTable(prev);
      next.xs.push(Math.max(...prev.xs) + 1);
      next.p.push(prev.ys.map(() => 0));
      return next;
    });
  }

  function addY() {
    setTable((prev) => {
      if (prev.ys.length >= MAX_VALUES) {
        return prev;
      }
      const next = cloneTable(prev);
      next.ys.push(Math.max(...prev.ys) + 1);
      next.p.forEach((row) => row.push(0));
      return next;
    });
  }

  function removeX() {
    setTable((prev) => {
      if (prev.xs.length <= 1) {
        return prev;
      }
      const next = cloneTable(prev);
      next.xs.pop();
      next.p.pop();
      return next;
    });
    setFocus((f) => (f && f.kind === "row" && f.index >= table.xs.length - 1 ? { kind: "row", index: 0 } : f));
  }

  function removeY() {
    setTable((prev) => {
      if (prev.ys.length <= 1) {
        return prev;
      }
      const next = cloneTable(prev);
      next.ys.pop();
      next.p.forEach((row) => row.pop());
      return next;
    });
    setFocus((f) => (f && f.kind === "col" && f.index >= table.ys.length - 1 ? { kind: "col", index: 0 } : f));
  }

  const rowFocus = focus?.kind === "row" && focus.index < table.xs.length ? focus.index : null;
  const colFocus = focus?.kind === "col" && focus.index < table.ys.length ? focus.index : null;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">可编辑的联合分布表 P(X=x, Y=y)</p>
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
          <ActionButton onClick={addX} disabled={table.xs.length >= MAX_VALUES}>
            <Plus className="h-4 w-4" />
            增加 X 的取值
          </ActionButton>
          <ActionButton onClick={removeX} disabled={table.xs.length <= 1}>
            <Minus className="h-4 w-4" />
            减少 X 的取值
          </ActionButton>
          <ActionButton onClick={addY} disabled={table.ys.length >= MAX_VALUES}>
            <Plus className="h-4 w-4" />
            增加 Y 的取值
          </ActionButton>
          <ActionButton onClick={removeY} disabled={table.ys.length <= 1}>
            <Minus className="h-4 w-4" />
            减少 Y 的取值
          </ActionButton>
          <ActionButton onClick={() => setTable((prev) => normalizeJoint(prev))}>
            <Scale className="h-4 w-4" />
            按比例归一化（总和变为 1）
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTable(cloneTable(FAULT_TABLE));
              setFocus({ kind: "row", index: 0 });
            }}
          >
            <RotateCcw className="h-4 w-4" />
            恢复示例
          </ActionButton>
        </div>
        {validation.ok ? (
          <Notice tone="green">校验通过：所有联合概率之和 = {fmtP(total)}。</Notice>
        ) : (
          <div className="space-y-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm leading-7 text-[#991B1B]" role="alert">
            {validation.issues.map((issue) => (
              <p key={issue}>{issue}</p>
            ))}
            <p>边缘分布仍按当前数字求和，但总和不是 1 时它不是合法的概率分布。可以点击“按比例归一化”。</p>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 1：联合概率热力图与行和、列和（点击行标题或列标题）</h4>
          <JointHeatmap
            table={table}
            showSums
            highlightRow={rowFocus}
            highlightCol={colFocus}
            onRowClick={(i) => setFocus({ kind: "row", index: i })}
            onColClick={(j) => setFocus({ kind: "col", index: j })}
            ariaLabel="联合概率热力图，含每行每列之和"
          />
        </div>
        <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3">
          <h4 className="text-sm font-semibold text-[#166534]">边缘化的计算过程</h4>
          {rowFocus !== null ? (
            <div className="space-y-1 text-sm leading-7 text-[#14532D]">
              <p>你选择了第 {rowFocus + 1} 行：X = {table.xs[rowFocus]}。只关心 X，就把这一行里所有 Y 的情况加起来：</p>
              <p className="font-semibold tabular-nums">
                P(X={table.xs[rowFocus]}) = {table.ys.map((y) => `P(X=${table.xs[rowFocus]},Y=${y})`).join(" + ")}
              </p>
              <p className="font-semibold tabular-nums">
                = {sumExpression(marginX[rowFocus].terms)} = {fmtP(marginX[rowFocus].probability)}
              </p>
            </div>
          ) : null}
          {colFocus !== null ? (
            <div className="space-y-1 text-sm leading-7 text-[#14532D]">
              <p>你选择了第 {colFocus + 1} 列：Y = {table.ys[colFocus]}。只关心 Y，就把这一列里所有 X 的情况加起来：</p>
              <p className="font-semibold tabular-nums">
                P(Y={table.ys[colFocus]}) = {table.xs.map((x) => `P(X=${x},Y=${table.ys[colFocus]})`).join(" + ")}
              </p>
              <p className="font-semibold tabular-nums">
                = {sumExpression(marginY[colFocus].terms)} = {fmtP(marginY[colFocus].probability)}
              </p>
            </div>
          ) : null}
          <div className="overflow-x-auto rounded-lg border border-[#BBF7D0] bg-white">
            <table className="w-full min-w-[320px] text-left text-sm">
              <thead>
                <tr className="bg-[#DCFCE7] text-[#166534]">
                  <th className="px-2 py-1.5">X 的取值</th>
                  <th className="px-2 py-1.5">每一行求和</th>
                  <th className="px-2 py-1.5">P(X=x)</th>
                </tr>
              </thead>
              <tbody>
                {marginX.map((entry, i) => (
                  <tr key={i} className={rowFocus === i ? "bg-[#F0FDF4] font-semibold" : ""}>
                    <td className="px-2 py-1.5">X={entry.value}</td>
                    <td className="px-2 py-1.5 tabular-nums">{sumExpression(entry.terms)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtP(entry.probability)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#BBF7D0] bg-white">
            <table className="w-full min-w-[320px] text-left text-sm">
              <thead>
                <tr className="bg-[#DCFCE7] text-[#166534]">
                  <th className="px-2 py-1.5">Y 的取值</th>
                  <th className="px-2 py-1.5">每一列求和</th>
                  <th className="px-2 py-1.5">P(Y=y)</th>
                </tr>
              </thead>
              <tbody>
                {marginY.map((entry, j) => (
                  <tr key={j} className={colFocus === j ? "bg-[#F0FDF4] font-semibold" : ""}>
                    <td className="px-2 py-1.5">Y={entry.value}</td>
                    <td className="px-2 py-1.5 tabular-nums">{sumExpression(entry.terms)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtP(entry.probability)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 2：X 的边缘分布</h4>
          <CompareBars
            data={marginX.map((m) => ({ name: `X=${m.value}`, a: m.probability }))}
            aName="P(X=x)"
            xTitle="X 的取值"
            yTitle="边缘概率 P(X=x)"
            ariaLabel="X 的边缘分布柱状图"
          />
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 3：Y 的边缘分布</h4>
          <CompareBars
            data={marginY.map((m) => ({ name: `Y=${m.value}`, a: m.probability }))}
            aName="P(Y=y)"
            aColor="#0EA5E9"
            xTitle="Y 的取值"
            yTitle="边缘概率 P(Y=y)"
            ariaLabel="Y 的边缘分布柱状图"
          />
        </div>
      </div>
    </div>
  );
}
