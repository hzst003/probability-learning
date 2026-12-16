"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { Phase02QuizQuestion } from "../types";
import { RichText } from "./RichText";

const levelLabel: Record<Phase02QuizQuestion["level"], string> = {
  basic: "基础题",
  application: "应用题",
  comprehensive: "综合题",
};

/** 练习题展示不需要 verify 字段（verify 仅供验证脚本使用） */
export type QuizBlockQuestion = Omit<Phase02QuizQuestion, "verify">;

const optionLetters = ["A", "B", "C", "D", "E"];

interface QuizBlockProps {
  exercises: QuizBlockQuestion[];
}

export function QuizBlock({ exercises }: QuizBlockProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const answered = exercises.filter((q) => answers[q.id] !== undefined).length;
  const correct = exercises.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length;

  function choose(questionId: string, optionIndex: number) {
    setAnswers((prev) =>
      prev[questionId] !== undefined
        ? prev
        : { ...prev, [questionId]: optionIndex },
    );
  }

  function retry(questionId: string) {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  }

  return (
    <div className="space-y-5">
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm"
        aria-live="polite"
      >
        <span className="text-[#475569]">
          已作答 {answered} / {exercises.length} 题
        </span>
        <span className="font-medium text-[#166534]">答对 {correct} 题</span>
      </div>

      {exercises.map((question, qIndex) => {
        const selected = answers[question.id];
        const done = selected !== undefined;
        const isCorrect = done && selected === question.correctIndex;

        return (
          <article
            key={question.id}
            className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#2563EB]/10 px-2 py-0.5 text-xs font-medium text-[#2563EB]">
                第 {qIndex + 1} 题 · {levelLabel[question.level]}
              </span>
            </div>
            <p className="text-[15px] leading-7 text-[#0F172A]">
              <RichText text={question.question} />
            </p>

            <ul className="space-y-2">
              {question.options.map((option, oIndex) => {
                const isSelected = selected === oIndex;
                const isAnswer = question.correctIndex === oIndex;
                let style =
                  "border-[#E2E8F0] bg-white hover:border-[#2563EB] hover:bg-[#EFF6FF]";
                if (done && isAnswer) {
                  style = "border-[#16A34A] bg-[#F0FDF4]";
                } else if (done && isSelected) {
                  style = "border-[#DC2626] bg-[#FEF2F2]";
                } else if (done) {
                  style = "border-[#E2E8F0] bg-white";
                }

                return (
                  <li key={oIndex}>
                    <button
                      type="button"
                      onClick={() => choose(question.id, oIndex)}
                      disabled={done}
                      aria-pressed={isSelected}
                      className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition disabled:cursor-default ${style}`}
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-xs font-semibold text-[#475569]">
                        {optionLetters[oIndex]}
                      </span>
                      <span className="min-w-0 flex-1 break-words leading-6 text-[#0F172A]">
                        <RichText text={option.text} />
                      </span>
                      {done && isAnswer ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
                      ) : null}
                      {done && isSelected && !isAnswer ? (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
                      ) : null}
                    </button>
                    {done ? (
                      <p
                        className={`mt-1 px-3 text-xs leading-6 ${
                          isAnswer ? "text-[#166534]" : "text-[#64748B]"
                        }`}
                      >
                        {isAnswer ? "正确原因：" : "错误原因："}
                        <RichText text={option.note} />
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            {done ? (
              <div
                className={`space-y-2 rounded-lg border p-3 text-sm leading-7 ${
                  isCorrect
                    ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]"
                    : "border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]"
                }`}
                role="status"
              >
                <p className="font-semibold">
                  {isCorrect ? "回答正确！" : "回答错误。"}
                  正确答案：{optionLetters[question.correctIndex]}
                </p>
                <p className="text-[#334155]">
                  <span className="font-medium text-[#0F172A]">详细解析：</span>
                  <RichText text={question.explanation} />
                </p>
                <button
                  type="button"
                  onClick={() => retry(question.id)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  <RotateCcw className="h-4 w-4" />
                  重做这道题
                </button>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
