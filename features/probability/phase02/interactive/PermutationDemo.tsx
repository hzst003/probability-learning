"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import {
  factorial,
  formatNumber,
  listPermutations,
  permutation,
} from "../utils/counting";

const PEOPLE = ["甲", "乙", "丙", "丁"];
const ROLES = ["项目经理", "技术负责人", "财务负责人"];

const selectClass =
  "w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]";

export function PermutationDemo() {
  // 每个岗位选中的人的下标，-1 表示还没选
  const [assign, setAssign] = useState<number[]>([-1, -1, -1]);
  const [showAll, setShowAll] = useState(false);
  const [n, setN] = useState(4);
  const [r, setR] = useState(3);

  const all = listPermutations(PEOPLE, 3);
  const complete = assign.every((v) => v >= 0);

  function setRole(roleIndex: number, value: number) {
    setAssign((prev) => prev.map((v, i) => (i === roleIndex ? value : v)));
  }

  function swapFirstTwo() {
    setAssign((prev) => [prev[1], prev[0], prev[2]]);
  }

  function changeN(next: number) {
    setN(next);
    setR((prev) => Math.min(prev, next));
  }

  const result = permutation(n, r);
  const factors = Array.from({ length: r }, (_, i) => n - i);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示一：4 人选 3 人担任 3 个不同岗位
        </p>
        <p className="text-sm text-[#475569]">
          给每个岗位选一个人。已经被选走的人，在其他岗位里会变灰，因为每人只能担任一个岗位。
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          {ROLES.map((role, roleIndex) => (
            <label key={role} className="space-y-1 text-sm text-[#475569]">
              {roleIndex + 1}. {role}
              <select
                className={selectClass}
                value={assign[roleIndex]}
                onChange={(e) => setRole(roleIndex, Number(e.target.value))}
              >
                <option value={-1}>请选择</option>
                {PEOPLE.map((person, personIndex) => (
                  <option
                    key={person}
                    value={personIndex}
                    disabled={
                      assign[roleIndex] !== personIndex &&
                      assign.includes(personIndex)
                    }
                  >
                    {person}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!(assign[0] >= 0 && assign[1] >= 0)}
            onClick={swapFirstTwo}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2563EB] px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeftRight className="h-4 w-4" />
            交换“项目经理”与“技术负责人”
          </button>
          <button
            type="button"
            onClick={() => setAssign([-1, -1, -1])}
            className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#475569] transition hover:border-[#2563EB]"
          >
            清空
          </button>
        </div>

        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm leading-7 text-[#14532D]" role="status">
          {complete ? (
            <p>
              当前安排：
              {ROLES.map(
                (role, i) => `${role}=${PEOPLE[assign[i]]}${i < 2 ? "，" : ""}`,
              )}
              。把前两个岗位的人交换，人没变，但安排变成了另一种，这就是“顺序（位置）不同，结果不同”。
            </p>
          ) : (
            <p>请为 3 个岗位都选择人员。每个岗位的可选人数会随着前面的选择而减少：4、3、2。</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          aria-expanded={showAll}
          className="rounded-lg border border-[#2563EB] px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
        >
          {showAll ? "收起全部安排" : `列出全部 ${all.length} 种安排`}
        </button>

        {showAll ? (
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {all.map((item, index) => (
              <li
                key={item.join("")}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm text-[#334155]"
              >
                {index + 1}. 经理{item[0]}，技术{item[1]}，财务{item[2]}
              </li>
            ))}
          </ol>
        ) : null}
      </div>

      <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示二：排列数计算器 A(n, r)
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm text-[#475569]">
            n：一共有多少个不同的元素
            <select
              className={selectClass}
              value={n}
              onChange={(e) => changeN(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm text-[#475569]">
            r：要取出并排列几个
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
            连乘写法：A({n},{r}) = {factors.join(" × ")} = {formatNumber(result)}
          </p>
          <p>
            阶乘写法：A({n},{r}) = {n}! ÷ {n - r}! = {formatNumber(factorial(n))} ÷{" "}
            {formatNumber(factorial(n - r))} ={" "}
            <span className="text-lg font-semibold">{formatNumber(result)}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
