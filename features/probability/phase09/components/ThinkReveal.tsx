"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";

interface ThinkRevealProps {
  question: string;
  thinking: string[];
  reveal: string;
}

/** 实际问题：先提出问题，让学习者思考，再展开思路 */
export function ThinkReveal({ question, thinking, reveal }: ThinkRevealProps) {
  const [shown, setShown] = useState(false);
  return (
    <div className="space-y-4">
      <p className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-base font-semibold leading-8 text-[#1E3A8A]">
        <RichText text={question} />
      </p>
      <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-4">
        <p className="mb-2 text-sm font-semibold text-[#C2410C]">先别看答案，想一想：</p>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-7 text-[#7C2D12]">
          {thinking.map((item, i) => (
            <li key={i}>
              <RichText text={item} />
            </li>
          ))}
        </ol>
      </div>
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-expanded={shown}
        className="inline-flex items-center gap-2 rounded-lg border border-[#2563EB] px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
      >
        {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        {shown ? "收起思路" : "想好了，查看思路"}
      </button>
      {shown ? (
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm leading-7 text-[#14532D]">
          <RichText text={reveal} />
        </div>
      ) : null}
    </div>
  );
}
