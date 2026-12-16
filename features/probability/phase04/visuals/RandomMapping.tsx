"use client";

import { useState } from "react";
import { WEEK_SALES, fmtMoney } from "../utils/random";

const TOP = 40;
const BOTTOM = 262;
const MIN = 2800;
const MAX = 5000;

function yOf(value: number): number {
  return BOTTOM - ((value - MIN) / (MAX - MIN)) * (BOTTOM - TOP);
}

/** 随机变量是“函数”：把每个试验结果（左）对应到一个实数（右）。点击左侧结果查看对应关系。 */
export function RandomMapping() {
  const [selected, setSelected] = useState(2);
  const chosen = WEEK_SALES[selected];

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
        <svg
          viewBox="0 0 640 300"
          className="h-auto w-full min-w-[520px]"
          role="img"
          aria-label="随机变量把试验结果映射为实数的示意图"
        >
          <text x="20" y="22" fontSize="13" fontWeight="700" fill="#0F172A">
            试验结果（样本空间 Ω）
          </text>
          <text x="400" y="22" fontSize="13" fontWeight="700" fill="#0F172A">
            实数轴（X 的取值）
          </text>

          {/* 右侧数轴 */}
          <line x1="520" y1={TOP - 10} x2="520" y2={BOTTOM + 14} stroke="#94A3B8" strokeWidth="2" />
          {[3000, 4000, 5000].map((tick) => (
            <g key={tick}>
              <line x1="514" y1={yOf(tick)} x2="526" y2={yOf(tick)} stroke="#94A3B8" />
              <text x="540" y={yOf(tick) + 4} fontSize="11" fill="#64748B">
                {tick}
              </text>
            </g>
          ))}

          {WEEK_SALES.map((item, i) => {
            const boxY = 38 + i * 48;
            const active = i === selected;
            const targetY = yOf(item.sales);
            return (
              <g
                key={item.day}
                onClick={() => setSelected(i)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`选择${item.day}的销售情况`}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelected(i);
                  }
                }}
              >
                <line
                  x1="220"
                  y1={boxY + 17}
                  x2="516"
                  y2={targetY}
                  stroke={active ? "#2563EB" : "#CBD5E1"}
                  strokeWidth={active ? 3 : 1.5}
                />
                <rect
                  x="20"
                  y={boxY}
                  width="200"
                  height="34"
                  rx="8"
                  fill={active ? "#EFF6FF" : "#F8FAFC"}
                  stroke={active ? "#2563EB" : "#CBD5E1"}
                  strokeWidth={active ? 2 : 1}
                />
                <text x="34" y={boxY + 22} fontSize="13" fontWeight={active ? 700 : 500} fill="#0F172A">
                  {item.day}的销售情况
                </text>
                <circle cx="520" cy={targetY} r={active ? 7 : 5} fill={active ? "#2563EB" : "#94A3B8"} />
                <text
                  x="460"
                  y={targetY + 4}
                  textAnchor="end"
                  fontSize="12"
                  fontWeight={active ? 700 : 400}
                  fill={active ? "#1D4ED8" : "#64748B"}
                >
                  {item.sales}
                </text>
              </g>
            );
          })}
          <text x="320" y="290" textAnchor="middle" fontSize="12" fill="#64748B">
            箭头 = 随机变量 X：每个结果恰好对应一个数
          </text>
        </svg>
      </div>
      <p className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-sm leading-7 text-[#1E3A8A]" role="status">
        你选中了“{chosen.day}的销售情况”，随机变量把它对应到数 <strong>{chosen.sales}</strong>，
        写作 X({chosen.day}) = {chosen.sales}（{fmtMoney(chosen.sales)}）。
      </p>
    </div>
  );
}
