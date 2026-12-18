import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Briefcase, CheckCircle2, Lightbulb, Search, Target } from "lucide-react";
import { getLessonById } from "@/features/probability/utils/lessonHelpers";
import { FormulaCard } from "../../phase02/components/FormulaCard";
import { KnowledgeBlockView } from "../../phase02/components/KnowledgeBlockView";
import { QuizBlock } from "../../phase02/components/QuizBlock";
import { RichText } from "../../phase02/components/RichText";
import { SectionCard } from "../../phase02/components/SectionCard";
import { SummaryCards } from "../../phase02/components/SummaryCards";
import { DataTable } from "../../phase03/components/DataTable";
import { DerivationCard } from "../../phase03/components/DerivationCard";
import { ThinkReveal } from "../../phase09/components/ThinkReveal";
import type { Phase18LessonBody } from "../types";

interface LessonBody18Props {
  content: Phase18LessonBody;
  /** 第 8 步“动态可视化”的内容 */
  figures: ReactNode;
  /** 第 9 步交互实验组件 */
  interactive: ReactNode;
  /** 本节总结之后追加的内容（例如课程完成提示） */
  afterSummary?: ReactNode;
}

/** 13 个教学步骤的页面主体（第 91—100 课共用） */
export function LessonBody18({ content, figures, interactive, afterSummary }: LessonBody18Props) {
  const nextLesson = getLessonById(content.id + 1);

  return (
    <>
      <SectionCard id="scenario" index={1} title="现实生活问题">
        <div className="space-y-4">
          <div className="flex gap-3 rounded-xl bg-[#EFF6FF] p-4">
            <Lightbulb className="mt-1 h-5 w-5 shrink-0 text-[#2563EB]" />
            <p className="text-[15px] leading-7 text-[#0F172A]">
              <RichText text={content.intro.scenario} />
            </p>
          </div>
          <ThinkReveal question={content.intro.question} thinking={content.intro.thinking} reveal={content.intro.reveal} />
        </div>
      </SectionCard>

      <SectionCard id="problem-analysis" index={2} title="问题分析：把现实问题翻译成数学问题">
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                <tr>
                  <th className="px-3 py-2">现实中想知道</th>
                  <th className="px-3 py-2">对应的数学概念 / 工具</th>
                </tr>
              </thead>
              <tbody>
                {content.problemAnalysis.map((row) => (
                  <tr key={row.question} className="border-t border-[#F1F5F9]">
                    <td className="px-3 py-2 text-[#334155]">
                      <span className="inline-flex gap-2">
                        <Search className="mt-1 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                        <RichText text={row.question} />
                      </span>
                    </td>
                    <td className="px-3 py-2 font-medium text-[#0F172A]">
                      <RichText text={row.concept} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3 text-sm leading-7 text-[#9A3412]">
            <RichText text={content.analysisNote} />
          </p>
        </div>
      </SectionCard>

      <SectionCard id="goals" index={3} title="本节课学习目标">
        <ul className="grid gap-2 sm:grid-cols-2">
          {content.goals.map((goal) => (
            <li key={goal} className="flex gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm leading-7 text-[#334155]">
              <Target className="mt-1 h-4 w-4 shrink-0 text-[#2563EB]" />
              <RichText text={goal} />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard id="knowledge" index={4} title="基础概念">
        <div className="space-y-4">
          {content.knowledge.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="formula" index={5} title="数学公式（每个符号都有解释）">
        <div className="space-y-4">
          {content.formulas.map((formula, index) => (
            <FormulaCard key={formula.title} formula={formula} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="derivation" index={6} title="公式逐步推导">
        <div className="space-y-4">
          {content.derivations.map((derivation, index) => (
            <DerivationCard key={derivation.title} derivation={derivation} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="data" index={7} title="带数字的实际例子">
        <div className="space-y-5">
          {content.data.tables.map((table) => (
            <DataTable key={table.title} table={table} />
          ))}
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="mb-2 text-sm font-semibold text-[#1D4ED8]">从计算中看到什么</p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#1E3A8A]">
              {content.data.observations.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>

      <SectionCard id="figures" index={8} title="动态可视化实验（由程序实时计算）">
        <div className="space-y-5">{figures}</div>
      </SectionCard>

      <SectionCard id="interactive" index={9} title={`交互实验：${content.interactive.title}`}>
        <div className="space-y-3">
          <p className="text-sm leading-7 text-[#475569]">
            <RichText text={content.interactive.description} />
          </p>
          <ol className="flex flex-wrap gap-2 text-xs text-[#475569]">
            {content.interactive.steps.map((step, index) => (
              <li key={step} className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5">
                <span className="mr-1 font-semibold text-[#2563EB]">{index + 1}.</span>
                <RichText text={step} />
              </li>
            ))}
          </ol>
          {interactive}
        </div>
      </SectionCard>

      <SectionCard id="analysis" index={10} title="实验结果分析">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="mb-2 text-sm font-semibold text-[#1D4ED8]">实验中应该观察到</p>
            <ul className="space-y-1.5 text-sm leading-7 text-[#1E3A8A]">
              {content.analysis.observations.map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2 className="mt-1.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-4">
            <p className="mb-2 text-sm font-semibold text-[#9A3412]">需要特别注意</p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#9A3412]">
              {content.analysis.cautions.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>

      <SectionCard id="applications" index={11} title="实际应用">
        <div className="grid gap-3 md:grid-cols-2">
          {content.applications.map((app) => (
            <div key={app.title} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-[#2563EB]">
                <Briefcase className="h-3.5 w-3.5" />
                {app.field}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">{app.title}</p>
              <p className="mt-1 text-sm leading-7 text-[#475569]">
                <RichText text={app.text} />
              </p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard id="exercises" index={12} title="课后练习（3 题，由易到难）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={13} title="本节总结">
        <div className="space-y-5">
          <SummaryCards summary={content.summary} />
          <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <h3 className="text-base font-semibold text-[#1D4ED8]">{content.next.title}</h3>
            <p className="text-sm leading-7 text-[#1E3A8A]">
              <RichText text={content.next.reason} />
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-7 text-[#1E3A8A]">
              {content.next.questions.map((question) => (
                <li key={question}>
                  <RichText text={question} />
                </li>
              ))}
            </ul>
            {nextLesson ? (
              <Link
                href={nextLesson.route}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
              >
                前往下一课：第 {nextLesson.id} 课 {nextLesson.title}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
        </div>
      </SectionCard>

      {afterSummary}
    </>
  );
}
