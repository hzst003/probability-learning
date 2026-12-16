"use client";

import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";
import { AlertTriangle, BookOpen, CheckSquare, Sigma } from "lucide-react";
import type { Phase02Summary } from "../types";
import { RichText } from "./RichText";

interface SummaryCardsProps {
  summary: Phase02Summary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#1D4ED8]">
          <BookOpen className="h-4 w-4" />
          核心概念
        </h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#1E3A8A]">
          {summary.concepts.map((item, index) => (
            <li key={index}>
              <RichText text={item} />
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <Sigma className="h-4 w-4 text-[#2563EB]" />
          重要公式
        </h3>
        <ul className="space-y-2 text-sm">
          {summary.formulas.map((item, index) => (
            <li
              key={index}
              className="lesson-formula-scroll rounded-lg bg-[#F8FAFC] px-3 py-2"
            >
              <InlineMath math={item} />
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#166534]">
          <CheckSquare className="h-4 w-4" />
          使用条件
        </h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#14532D]">
          {summary.conditions.map((item, index) => (
            <li key={index}>
              <RichText text={item} />
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#C2410C]">
          <AlertTriangle className="h-4 w-4" />
          容易混淆的知识点
        </h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#7C2D12]">
          {summary.pitfalls.map((item, index) => (
            <li key={index}>
              <RichText text={item} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
