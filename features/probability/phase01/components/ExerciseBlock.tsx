"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Phase01Exercise } from "../types";

const typeLabel: Record<Phase01Exercise["type"], string> = {
  concept: "基础概念",
  calculation: "数字计算",
  application: "现实应用",
};

interface ExerciseBlockProps {
  exercises: Phase01Exercise[];
}

export function ExerciseBlock({ exercises }: ExerciseBlockProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {exercises.map((exercise, index) => {
        const open = openId === exercise.id;
        return (
          <div
            key={exercise.id}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
          >
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#2563EB]/10 px-2 py-0.5 text-xs font-medium text-[#2563EB]">
                第 {index + 1} 题 · {typeLabel[exercise.type]}
              </span>
            </div>
            <p className="text-sm leading-7 text-[#0F172A]">{exercise.question}</p>
            <button
              type="button"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8]"
              onClick={() => setOpenId(open ? null : exercise.id)}
              aria-expanded={open}
            >
              {open ? "收起答案" : "查看答案与解析"}
              {open ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {open ? (
              <div className="mt-3 space-y-2 rounded-lg border border-[#E2E8F0] bg-white p-3 text-sm leading-7 text-[#475569]">
                <p>
                  <span className="font-medium text-[#0F172A]">答案：</span>
                  {exercise.answer}
                </p>
                <p>
                  <span className="font-medium text-[#0F172A]">解析：</span>
                  {exercise.explanation}
                </p>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
