"use client";

import { useState } from "react";
import { Dices, RotateCcw, Rows3 } from "lucide-react";
import { DailyBarChart } from "../charts/DailyBarChart";
import {
  SALES_MEAN,
  SALES_SD,
  WEEK_SALES,
  fmtMoney,
  sampleDailySales,
  salesStats,
} from "../utils/random";

const MAX_DAYS = 5000;
const INITIAL = WEEK_SALES.map((d) => d.sales);

/** 第 21 课：每日销售额模拟器 */
export function SalesSimulator() {
  // 前 5 天是课本里的真实记录，之后每点一次按钮追加模拟出来的天数
  const [history, setHistory] = useState<number[]>(INITIAL);
  const [current, setCurrent] = useState<number | null>(null);

  const stats = salesStats(history);
  const full = history.length >= MAX_DAYS;
  const recent = history.slice(-30);
  const offset = history.length - recent.length;
  const simulated = history.length - INITIAL.length;

  function simulateDays(days: number) {
    const room = MAX_DAYS - history.length;
    const count = Math.min(days, room);
    if (count <= 0) {
      return;
    }
    const added: number[] = [];
    for (let i = 0; i < count; i += 1) {
      added.push(sampleDailySales());
    }
    setCurrent(added[added.length - 1]);
    setHistory((prev) => [...prev, ...added]);
  }

  function reset() {
    setHistory(INITIAL);
    setCurrent(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => simulateDays(1)}
          disabled={full}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Dices className="h-4 w-4" />
          随机生成一天销售额
        </button>
        <button
          type="button"
          onClick={() => simulateDays(100)}
          disabled={full}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2563EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Rows3 className="h-4 w-4" />
          连续模拟 100 天
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#334155] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          <RotateCcw className="h-4 w-4" />
          重置
        </button>
      </div>
      {full ? (
        <p className="rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-sm text-[#9A3412]" role="status">
          已经累计 {MAX_DAYS} 天，达到上限。请点击“重置”重新开始。
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 sm:col-span-1" aria-live="polite">
          <p className="text-xs text-[#1D4ED8]">当前销售额 X</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#1E3A8A]">
            {current === null ? "—" : fmtMoney(current)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {current === null ? "点击上方按钮生成" : "最新一次模拟的结果"}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs text-[#64748B]">平均销售额（共 {stats.count} 天）</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#0F172A]">{fmtMoney(stats.mean)}</p>
        </div>
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
          <p className="text-xs text-[#166534]">最高销售额</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#166534]">{fmtMoney(stats.max)}</p>
        </div>
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
          <p className="text-xs text-[#991B1B]">最低销售额</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#991B1B]">{fmtMoney(stats.min)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">
          最近 {recent.length} 天的销售额（绿柱最高，红柱最低，虚线为平均值）
        </p>
        <DailyBarChart
          data={recent.map((sales, i) => ({ label: String(offset + i + 1), sales }))}
          average={stats.mean}
          xTitle="第几天"
          ariaLabel="最近 30 天销售额柱状图"
        />
      </div>

      <p className="text-xs leading-6 text-[#64748B]">
        说明：前 5 天是上表的真实记录，之后 {simulated} 天由电脑模拟。模拟假设：每天销售额围绕 {SALES_MEAN} 元上下波动
        （标准差约 {SALES_SD} 元），取整到 10 元，限制在 1500—6500 元。每次点击都会得到不同的结果，这就是“随机”。
      </p>
    </div>
  );
}
