"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

const TOPS = ["白T恤", "衬衫", "毛衣"];
const PANTS = ["牛仔裤", "休闲裤"];
const SHOES = ["运动鞋", "皮鞋"];

function Stepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
      <span className="text-sm text-[#334155]">{label}</span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`减少${label}`}
          disabled={value <= 1}
          onClick={() => onChange(value - 1)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] text-[#334155] transition hover:border-[#2563EB] disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-6 text-center font-semibold text-[#0F172A]">{value}</span>
        <button
          type="button"
          aria-label={`增加${label}`}
          disabled={value >= 9}
          onClick={() => onChange(value + 1)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] text-[#334155] transition hover:border-[#2563EB] disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </span>
    </div>
  );
}

export function MultiplicationDemo() {
  const [top, setTop] = useState(0);
  const [pants, setPants] = useState(0);
  const [shoes, setShoes] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const [m, setM] = useState(3);
  const [n, setN] = useState(2);
  const [k, setK] = useState(2);

  const all: string[] = [];
  TOPS.forEach((t) =>
    PANTS.forEach((p) => SHOES.forEach((s) => all.push(`${t} + ${p} + ${s}`))),
  );

  const selectClass =
    "w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BFDBFE]";

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示一：一步一步搭配一套衣服
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-sm text-[#475569]">
            第 1 步：选上衣（{TOPS.length} 种）
            <select
              className={selectClass}
              value={top}
              onChange={(e) => setTop(Number(e.target.value))}
            >
              {TOPS.map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm text-[#475569]">
            第 2 步：选裤子（{PANTS.length} 种）
            <select
              className={selectClass}
              value={pants}
              onChange={(e) => setPants(Number(e.target.value))}
            >
              {PANTS.map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm text-[#475569]">
            第 3 步：选鞋子（{SHOES.length} 种）
            <select
              className={selectClass}
              value={shoes}
              onChange={(e) => setShoes(Number(e.target.value))}
            >
              {SHOES.map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm leading-7 text-[#14532D]" role="status">
          <p>
            你搭配的这一套：
            <span className="font-semibold">
              {TOPS[top]} + {PANTS[pants]} + {SHOES[shoes]}
            </span>
          </p>
          <p>
            每一步的选择数：{TOPS.length} × {PANTS.length} × {SHOES.length} ={" "}
            <span className="font-semibold">{all.length}</span> 套
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          aria-expanded={showAll}
          className="rounded-lg border border-[#2563EB] px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
        >
          {showAll ? "收起全部搭配" : `列出全部 ${all.length} 套搭配`}
        </button>

        {showAll ? (
          <ol className="grid gap-2 sm:grid-cols-2">
            {all.map((item, index) => {
              const current = item === `${TOPS[top]} + ${PANTS[pants]} + ${SHOES[shoes]}`;
              return (
                <li
                  key={item}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${
                    current
                      ? "border-[#16A34A] bg-[#F0FDF4] font-medium text-[#166534]"
                      : "border-[#E2E8F0] bg-white text-[#334155]"
                  }`}
                >
                  {index + 1}. {item}
                </li>
              );
            })}
          </ol>
        ) : null}
      </div>

      <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
        <p className="text-sm font-semibold text-[#0F172A]">
          演示二：数量计算器（改变每一步的选择数）
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          <Stepper label="上衣种数" value={m} onChange={setM} />
          <Stepper label="裤子种数" value={n} onChange={setN} />
          <Stepper label="鞋子种数" value={k} onChange={setK} />
        </div>
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-sm leading-7 text-[#1E3A8A]" role="status">
          <p>
            分步相乘：{m} × {n} × {k} ={" "}
            <span className="text-lg font-semibold">{m * n * k}</span> 种穿搭
          </p>
          <p>
            对比：如果误用加法，会得到 {m} + {n} + {k} = {m + n + k}，这只是“任选一件单品”的数量，不是“一套”的数量。
          </p>
        </div>
      </div>
    </div>
  );
}
