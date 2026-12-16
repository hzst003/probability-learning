"use client";

import { useState } from "react";

interface Category {
  id: string;
  name: string;
  drinks: string[];
}

const CATEGORIES: Category[] = [
  { id: "juice", name: "果汁", drinks: ["苹果汁", "橙汁", "西瓜汁"] },
  { id: "tea", name: "茶饮", drinks: ["红茶", "绿茶"] },
  { id: "coffee", name: "咖啡", drinks: ["美式", "拿铁", "卡布奇诺", "摩卡"] },
];

export function AdditionDemo() {
  const [enabled, setEnabled] = useState<string[]>(["juice", "tea", "coffee"]);
  const [picked, setPicked] = useState<string | null>(null);

  const active = CATEGORIES.filter((c) => enabled.includes(c.id));
  const total = active.reduce((sum, c) => sum + c.drinks.length, 0);

  function toggle(id: string) {
    setEnabled((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      return next;
    });
    setPicked(null);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#475569]">
        第 1 步：点击下面的类别按钮，决定菜单上提供哪些类别。第 2 步：点一杯饮料，体验“顾客只选一杯”。
      </p>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => {
          const on = enabled.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(c.id)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                on
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#2563EB]"
              }`}
            >
              {c.name}（{c.drinks.length} 种）{on ? "· 已开启" : "· 已关闭"}
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {active.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-[#E2E8F0] bg-white p-3"
          >
            <p className="mb-2 text-sm font-semibold text-[#0F172A]">
              {c.name}类：{c.drinks.length} 种
            </p>
            <div className="flex flex-wrap gap-2">
              {c.drinks.map((drink) => (
                <button
                  key={drink}
                  type="button"
                  onClick={() => setPicked(drink)}
                  aria-pressed={picked === drink}
                  className={`rounded-md border px-2.5 py-1 text-sm transition ${
                    picked === drink
                      ? "border-[#16A34A] bg-[#F0FDF4] font-medium text-[#166534]"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#2563EB]"
                  }`}
                >
                  {drink}
                </button>
              ))}
            </div>
          </div>
        ))}
        {active.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#CBD5E1] p-4 text-sm text-[#64748B] sm:col-span-3">
            现在没有开启任何类别，选择方式为 0 种。请至少开启一个类别。
          </p>
        ) : null}
      </div>

      <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4" role="status">
        <p className="text-sm text-[#14532D]">总选择数</p>
        <p className="mt-1 text-lg font-semibold text-[#166534]">
          {active.length > 0
            ? `N = ${active.map((c) => c.drinks.length).join(" + ")} = ${total} 种`
            : "N = 0 种"}
        </p>
        <p className="mt-2 text-sm leading-7 text-[#14532D]">
          {picked
            ? `你选了「${picked}」。这只是 ${total} 种选择中的 1 种，选了它就不可能同时选别的饮料，所以各类之间是“相加”关系。`
            : "还没有选择饮料，点上面任意一杯试试。"}
        </p>
      </div>
    </div>
  );
}
