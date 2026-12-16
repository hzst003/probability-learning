"use client";

import { useState } from "react";

const X0 = 40;
const X1 = 600;

/** 离散 vs 连续：上方是一个个分开的点，下方是一整段连续的数 */
export function DiscreteContinuous() {
  const [weight, setWeight] = useState(100.0);
  const weightX = X0 + ((weight - 98) / 4) * (X1 - X0);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
        <svg
          viewBox="0 0 640 250"
          className="h-auto w-full min-w-[520px]"
          role="img"
          aria-label="离散型随机变量与连续型随机变量的数轴对比"
        >
          <text x="40" y="24" fontSize="13" fontWeight="700" fill="#0F172A">
            离散型：一天的故障次数 X（取值可以一个一个列出来）
          </text>
          <line x1={X0} y1="70" x2={X1} y2="70" stroke="#CBD5E1" strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const cx = X0 + 20 + k * 104;
            return (
              <g key={k}>
                <circle cx={cx} cy="70" r="9" fill="#2563EB" />
                <text x={cx} y="102" textAnchor="middle" fontSize="13" fill="#0F172A">
                  {k}
                </text>
              </g>
            );
          })}
          <text x="40" y="126" fontSize="12" fill="#64748B">
            点与点之间是空的：1 次和 2 次之间不存在“1.5 次故障”。
          </text>

          <text x="40" y="164" fontSize="13" fontWeight="700" fill="#0F172A">
            连续型：产品重量 Y（可以取一整个区间里的任何数）
          </text>
          <line x1={X0} y1="204" x2={X1} y2="204" stroke="#CBD5E1" strokeWidth="2" />
          <rect x={X0} y="198" width={X1 - X0} height="12" rx="6" fill="#86EFAC" />
          {[98, 99, 100, 101, 102].map((g, i) => (
            <g key={g}>
              <line x1={X0 + i * 140} y1="212" x2={X0 + i * 140} y2="220" stroke="#64748B" />
              <text x={X0 + i * 140} y="236" textAnchor="middle" fontSize="12" fill="#475569">
                {g} g
              </text>
            </g>
          ))}
          <circle cx={weightX} cy="204" r="9" fill="#16A34A" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      </div>

      <div className="space-y-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
        <label htmlFor="weight-slider" className="flex items-baseline justify-between text-sm text-[#475569]">
          <span>拖动绿点：产品重量 Y</span>
          <span className="font-semibold tabular-nums text-[#166534]">{weight.toFixed(3)} g</span>
        </label>
        <input
          id="weight-slider"
          type="range"
          min={98}
          max={102}
          step={0.001}
          value={weight}
          onChange={(event) => setWeight(Number(event.target.value))}
          className="h-2 w-full cursor-pointer accent-[#16A34A]"
        />
        <p className="text-xs leading-6 text-[#64748B]">
          无论两个重量多接近（如 100.000 g 与 100.001 g），中间总还有新的数，
          所以不能把连续型的取值“一个一个列出来”。
        </p>
      </div>
    </div>
  );
}
