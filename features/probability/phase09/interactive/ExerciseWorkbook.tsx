"use client";

import "katex/dist/katex.min.css";
import { useId, useState } from "react";
import { BlockMath } from "react-katex";
import { CheckCircle2, Eye, EyeOff, XCircle } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { DataTable } from "../../phase03/components/DataTable";
import { workbookProblems } from "../data/workbook";
import type { Phase09WorkbookProblem } from "../types";

const LEVEL_LABEL: Record<Phase09WorkbookProblem["level"], string> = {
  basic: "基础题",
  application: "应用题",
  comprehensive: "综合题",
};

type Verdict = "correct" | "wrong" | "invalid" | null;

function ProblemCard({ problem, index }: { problem: Phase09WorkbookProblem; index: number }) {
  const inputId = useId();
  const [text, setText] = useState("");
  const [choice, setChoice] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<Verdict>(null);
  const [showSteps, setShowSteps] = useState(false);

  const check = problem.check;

  function submit() {
    if (check.kind === "number") {
      const value = Number(text.trim());
      if (text.trim() === "" || !Number.isFinite(value)) {
        setVerdict("invalid");
        return;
      }
      setVerdict(Math.abs(value - check.expected) <= check.tolerance ? "correct" : "wrong");
    } else {
      if (choice === null) {
        setVerdict("invalid");
        return;
      }
      setVerdict(choice === check.correctIndex ? "correct" : "wrong");
    }
  }

  const revealed = showSteps || verdict === "correct";

  return (
    <article className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5" aria-labelledby={`${inputId}-title`}>
      <header className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-sm font-semibold text-white">{index}</span>
        <h3 id={`${inputId}-title`} className="text-base font-semibold text-[#0F172A]">
          <RichText text={problem.title} />
        </h3>
        <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-xs font-medium text-[#1D4ED8]">{LEVEL_LABEL[problem.level]}</span>
      </header>

      <section className="space-y-1">
        <p className="text-sm font-semibold text-[#1D4ED8]">题目</p>
        <p className="text-[15px] leading-7 text-[#0F172A]">
          <RichText text={problem.question} />
        </p>
      </section>
      <section className="space-y-1 rounded-lg bg-[#F8FAFC] p-3">
        <p className="text-sm font-semibold text-[#475569]">背景</p>
        <p className="text-sm leading-7 text-[#334155]">
          <RichText text={problem.background} />
        </p>
      </section>
      <section className="space-y-3">
        <p className="text-sm font-semibold text-[#475569]">数据</p>
        {problem.data.map((table) => (
          <DataTable key={table.title} table={table} />
        ))}
      </section>
      <section className="space-y-1 rounded-lg border border-[#FED7AA] bg-[#FFF7ED] p-3">
        <p className="text-sm font-semibold text-[#C2410C]">操作提示</p>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-7 text-[#7C2D12]">
          {problem.hints.map((hint, i) => (
            <li key={i}>
              <RichText text={hint} />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-3">
        <p className="text-sm font-semibold text-[#1D4ED8]">你的答案：{check.label}</p>
        {check.kind === "number" ? (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={inputId} className="sr-only">
              {check.label}
            </label>
            <input
              id={inputId}
              inputMode="decimal"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setVerdict(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  submit();
                }
              }}
              placeholder="输入数字"
              className="w-40 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm tabular-nums outline-none focus:border-[#2563EB]"
            />
            {check.unit ? <span className="text-sm text-[#475569]">{check.unit}</span> : null}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={check.label}>
            {check.options.map((option, i) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={choice === i}
                onClick={() => {
                  setChoice(i);
                  setVerdict(null);
                }}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  choice === i ? "border-[#2563EB] bg-[#2563EB] text-white" : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={submit} className="rounded-lg bg-[#2563EB] px-4 py-1.5 text-sm font-medium text-white transition hover:bg-[#1D4ED8]">
            检查答案
          </button>
          <button
            type="button"
            onClick={() => setShowSteps((v) => !v)}
            aria-expanded={showSteps}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-1.5 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
          >
            {showSteps ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showSteps ? "收起分步计算与解析" : "查看分步计算与解析"}
          </button>
        </div>
        <div aria-live="polite" className="text-sm">
          {verdict === "correct" ? (
            <p className="flex items-center gap-1.5 font-medium text-[#166534]">
              <CheckCircle2 className="h-4 w-4" />
              回答正确！{problem.answer}
            </p>
          ) : null}
          {verdict === "wrong" ? (
            <p className="flex items-center gap-1.5 font-medium text-[#991B1B]">
              <XCircle className="h-4 w-4" />
              还不对，再对照上面的操作提示检查一下计算（也可以点“查看分步计算与解析”）。
            </p>
          ) : null}
          {verdict === "invalid" ? <p className="font-medium text-[#C2410C]">{check.kind === "number" ? "请先输入一个有效的数字。" : "请先选择一个方案。"}</p> : null}
        </div>
      </section>

      {revealed ? (
        <>
          <section className="space-y-3">
            <p className="text-sm font-semibold text-[#475569]">分步计算</p>
            <ol className="space-y-3">
              {problem.steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/10 text-xs font-semibold text-[#2563EB]">{i + 1}</span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm leading-7 text-[#334155]">
                      <RichText text={step.text} />
                    </p>
                    {step.tex && step.tex.length > 0 ? (
                      <div className="lesson-formula-scroll rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-center">
                        {step.tex.map((line, lineIndex) => (
                          <BlockMath key={lineIndex} math={line} />
                        ))}
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className="space-y-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3">
            <p className="text-sm font-semibold text-[#166534]">答案：{problem.answer}</p>
            <p className="text-sm font-semibold text-[#166534]">答案解析</p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-7 text-[#14532D]">
              {problem.explanation.map((line, i) => (
                <li key={i}>
                  <RichText text={line} />
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </article>
  );
}

/** 第 50 课：5 道综合练习（题目 / 背景 / 数据 / 操作提示 / 分步计算 / 答案解析） */
export function ExerciseWorkbook() {
  return (
    <div className="space-y-5">
      {workbookProblems.map((problem, index) => (
        <ProblemCard key={problem.id} problem={problem} index={index + 1} />
      ))}
    </div>
  );
}
