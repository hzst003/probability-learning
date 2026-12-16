"use client";

import { useState } from "react";
import {
  combination,
  factorial,
  formatNumber,
  listCombinations,
  listPermutations,
  permutation,
} from "../utils/counting";

const PEOPLE = ["A", "B", "C", "D", "E"];
const TEAM_SIZE = 3;

const selectClass =
  "w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]";

export function CombinationDemo() {
  const [chosen, setChosen] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [n, setN] = useState(5);
  const [r, setR] = useState(3);

  const allGroups = listCombinations(PEOPLE, TEAM_SIZE);
  const orderings =
    chosen.length === TEAM_SIZE ? listPermutations(chosen, TEAM_SIZE) : [];

  function toggle(person: string) {
    setChosen((prev) => {
      if (prev.includes(person)) {
        return prev.filter((p) => p !== person);
      }
      if (prev.length >= TEAM_SIZE) {
        return prev;
      }
      return [...prev, person].sort();
    });
  }

  function changeN(next: number) {
    setN(next);
    setR((prev) => Math.min(prev, next));
  }

  const result = combination(n, r);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示一：A、B、C、D、E 五人中选 3 人组成维护小组
        </p>
        <p className="text-sm text-[#475569]">
          点击人员按钮选人（再点一次取消），选满 3 人后，看看这 3 人有多少种排法，却只算 1 个小组。
        </p>

        <div className="flex flex-wrap gap-2">
          {PEOPLE.map((person) => {
            const on = chosen.includes(person);
            const full = chosen.length >= TEAM_SIZE && !on;
            return (
              <button
                key={person}
                type="button"
                aria-pressed={on}
                disabled={full}
                onClick={() => toggle(person)}
                className={`h-11 w-11 rounded-full border text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  on
                    ? "border-[#2563EB] bg-[#2563EB] text-white"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
                }`}
              >
                {person}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setChosen([])}
            className="rounded-lg border border-[#E2E8F0] px-3 text-sm text-[#475569] transition hover:border-[#2563EB]"
          >
            清空
          </button>
        </div>

        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm leading-7 text-[#14532D]" role="status">
          {chosen.length < TEAM_SIZE ? (
            <p>已选 {chosen.length} / {TEAM_SIZE} 人：{chosen.join("、") || "（还没选）"}</p>
          ) : (
            <>
              <p className="font-semibold">
                小组 {"{"}
                {chosen.join(", ")}
                {"}"}：只算 1 种组合
              </p>
              <p>
                这 3 人如果排顺序，有 {orderings.length} 种排法：
                {orderings.map((o) => o.join("")).join("、")}。
              </p>
              <p>
                但对设备维护小组来说，大家职责相同，这 {orderings.length} 种排法是同一个小组，所以只计 1 次。
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          aria-expanded={showAll}
          className="rounded-lg border border-[#2563EB] px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
        >
          {showAll ? "收起全部小组" : `列出全部 ${allGroups.length} 种小组`}
        </button>

        {showAll ? (
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {allGroups.map((group, index) => {
              const same =
                chosen.length === TEAM_SIZE && group.join("") === chosen.join("");
              return (
                <li
                  key={group.join("")}
                  className={`rounded-lg border px-3 py-1.5 text-center text-sm ${
                    same
                      ? "border-[#16A34A] bg-[#F0FDF4] font-semibold text-[#166534]"
                      : "border-[#E2E8F0] bg-white text-[#334155]"
                  }`}
                >
                  {index + 1}. {group.join("")}
                </li>
              );
            })}
          </ol>
        ) : null}
      </div>

      <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示二：组合数计算器 C(n, r)
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm text-[#475569]">
            n：一共有多少个不同的元素
            <select
              className={selectClass}
              value={n}
              onChange={(e) => changeN(Number(e.target.value))}
            >
              {Array.from({ length: 15 }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm text-[#475569]">
            r：要选出几个
            <select
              className={selectClass}
              value={r}
              onChange={(e) => setR(Number(e.target.value))}
            >
              {Array.from({ length: n }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-1 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-sm leading-7 text-[#1E3A8A]" role="status">
          <p>
            先算排列：A({n},{r}) = {formatNumber(permutation(n, r))}
          </p>
          <p>
            再除以 {r}! = {formatNumber(factorial(r))}（每个小组被重复数了 {formatNumber(factorial(r))} 次）
          </p>
          <p>
            C({n},{r}) = {formatNumber(permutation(n, r))} ÷ {formatNumber(factorial(r))} ={" "}
            <span className="text-lg font-semibold">{formatNumber(result)}</span>
          </p>
          <p>
            阶乘写法：{n}! ÷ ({r}! × {n - r}!) = {formatNumber(factorial(n))} ÷ (
            {formatNumber(factorial(r))} × {formatNumber(factorial(n - r))}) ={" "}
            {formatNumber(result)}
          </p>
        </div>
      </div>
    </div>
  );
}
