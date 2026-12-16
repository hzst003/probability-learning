"use client";

import { useState } from "react";
import { Undo2 } from "lucide-react";
import {
  combination,
  combinationWithRepetition,
  factorial,
  formatNumber,
  permutation,
  permutationWithRepetition,
} from "../utils/counting";

const DRINKS = ["美式", "拿铁", "红茶", "橙汁"];
const CUPS = 3;

const selectClass =
  "w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]";

export function RepeatDemo() {
  const [sequence, setSequence] = useState<string[]>([]);
  const [n, setN] = useState(4);
  const [r, setR] = useState(3);

  const counts = DRINKS.map((drink) => ({
    drink,
    count: sequence.filter((d) => d === drink).length,
  })).filter((item) => item.count > 0);

  const sameGroupOrders =
    sequence.length === CUPS
      ? factorial(CUPS) / counts.reduce((acc, item) => acc * factorial(item.count), 1)
      : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示一：连续点 3 杯饮料（4 种可选，可以重复）
        </p>
        <p className="text-sm text-[#475569]">
          依次点击饮料按钮，每点一次表示点了一杯。同一种饮料可以反复点击。
        </p>

        <div className="flex flex-wrap gap-2">
          {DRINKS.map((drink) => (
            <button
              key={drink}
              type="button"
              disabled={sequence.length >= CUPS}
              onClick={() => setSequence((prev) => [...prev, drink])}
              className="rounded-lg border border-[#2563EB] bg-white px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              + {drink}
            </button>
          ))}
          <button
            type="button"
            disabled={sequence.length === 0}
            onClick={() => setSequence((prev) => prev.slice(0, -1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#475569] transition hover:border-[#2563EB] disabled:opacity-40"
          >
            <Undo2 className="h-4 w-4" />
            撤销一杯
          </button>
          <button
            type="button"
            disabled={sequence.length === 0}
            onClick={() => setSequence([])}
            className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#475569] transition hover:border-[#2563EB] disabled:opacity-40"
          >
            清空
          </button>
        </div>

        <div className="space-y-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm leading-7 text-[#14532D]" role="status">
          <p>
            已点 {sequence.length} / {CUPS} 杯：
            <span className="font-semibold">
              {sequence.length > 0 ? sequence.join(" → ") : "（还没点）"}
            </span>
          </p>
          {sequence.length === CUPS ? (
            <>
              <p>
                有序看法（重复排列）：这是“按先后顺序”的 1 种点法，4 × 4 × 4 = 64 种点法中的一种。
              </p>
              <p>
                无序看法（重复组合）：只看各点了几杯，是
                {counts.map((c) => `「${c.drink}×${c.count}」`).join("、")}
                ，这样的杯数分配共有 20 种可能中的 1 种。
              </p>
              <p>
                和它“杯数完全相同、只是先后顺序不同”的点法共有{" "}
                <span className="font-semibold">{sameGroupOrders}</span> 种（
                {CUPS}! ÷ {counts.map((c) => `${c.count}!`).join(" ÷ ")} = {sameGroupOrders}
                ）。有序时它们算 {sameGroupOrders} 种，无序时只算 1 种。
              </p>
            </>
          ) : (
            <p>再点 {CUPS - sequence.length} 杯，就能看到顺序与杯数的关系。</p>
          )}
        </div>
      </div>

      <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示二：四种计数方式一键对比
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm text-[#475569]">
            n：有多少种选项
            <select
              className={selectClass}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm text-[#475569]">
            r：一共选几次（几杯 / 几位）
            <select
              className={selectClass}
              value={r}
              onChange={(e) => setR(Number(e.target.value))}
            >
              {Array.from({ length: 8 }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#EFF6FF] text-[#1D4ED8]">
                <th className="px-3 py-2">类型</th>
                <th className="px-3 py-2">顺序</th>
                <th className="px-3 py-2">重复</th>
                <th className="px-3 py-2">计算</th>
                <th className="px-3 py-2">结果</th>
              </tr>
            </thead>
            <tbody className="text-[#334155]">
              <tr className="border-t border-[#E2E8F0]">
                <td className="px-3 py-2 font-medium">普通排列</td>
                <td className="px-3 py-2">有序</td>
                <td className="px-3 py-2">不可重复</td>
                <td className="px-3 py-2">A({n},{r})</td>
                <td className="px-3 py-2 font-semibold">
                  {r > n ? "0（r 大于 n，无法选出）" : formatNumber(permutation(n, r))}
                </td>
              </tr>
              <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                <td className="px-3 py-2 font-medium">普通组合</td>
                <td className="px-3 py-2">无序</td>
                <td className="px-3 py-2">不可重复</td>
                <td className="px-3 py-2">C({n},{r})</td>
                <td className="px-3 py-2 font-semibold">
                  {r > n ? "0（r 大于 n，无法选出）" : formatNumber(combination(n, r))}
                </td>
              </tr>
              <tr className="border-t border-[#E2E8F0]">
                <td className="px-3 py-2 font-medium">重复排列</td>
                <td className="px-3 py-2">有序</td>
                <td className="px-3 py-2">可重复</td>
                <td className="px-3 py-2">
                  {n}^{r}
                </td>
                <td className="px-3 py-2 font-semibold text-[#166534]">
                  {formatNumber(permutationWithRepetition(n, r))}
                </td>
              </tr>
              <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                <td className="px-3 py-2 font-medium">重复组合</td>
                <td className="px-3 py-2">无序</td>
                <td className="px-3 py-2">可重复</td>
                <td className="px-3 py-2">
                  C({n + r - 1},{r})
                </td>
                <td className="px-3 py-2 font-semibold text-[#166534]">
                  {formatNumber(combinationWithRepetition(n, r))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm leading-7 text-[#475569]" role="status">
          当前 n = {n}，r = {r}：重复排列 {n}^{r} = {formatNumber(permutationWithRepetition(n, r))}；重复组合 C({n}+{r}−1, {r}) = C({n + r - 1}, {r}) ={" "}
          {formatNumber(combinationWithRepetition(n, r))}。两者不是同一个问题，数值通常也不相同。
        </p>
      </div>
    </div>
  );
}
