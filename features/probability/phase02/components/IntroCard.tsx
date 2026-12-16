"use client";

import { useState } from "react";
import { Eye, EyeOff, Lightbulb } from "lucide-react";
import type { Phase02LessonContent } from "../types";
import { RichText } from "./RichText";

interface IntroCardProps {
  intro: Phase02LessonContent["intro"];
}

export function IntroCard({ intro }: IntroCardProps) {
  const [shown, setShown] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 rounded-xl bg-[#EFF6FF] p-4">
        <Lightbulb className="mt-1 h-5 w-5 shrink-0 text-[#2563EB]" />
        <p className="text-[15px] leading-7 text-[#0F172A]">
          <RichText text={intro.scenario} />
        </p>
      </div>

      <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-4">
        <p className="mb-2 text-sm font-semibold text-[#C2410C]">
          先别看答案，想一想：
        </p>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-7 text-[#7C2D12]">
          {intro.thinking.map((item, itemIndex) => (
            <li key={itemIndex}>
              <RichText text={item} />
            </li>
          ))}
        </ol>
      </div>

      <button
        type="button"
        onClick={() => setShown((value) => !value)}
        aria-expanded={shown}
        className="inline-flex items-center gap-2 rounded-lg border border-[#2563EB] px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
      >
        {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        {shown ? "收起思路" : "想好了，查看思路"}
      </button>

      {shown ? (
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm leading-7 text-[#14532D]">
          <RichText text={intro.reveal} />
        </div>
      ) : null}
    </div>
  );
}

