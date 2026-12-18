import Link from "next/link";
import { ArrowRight, Lightbulb } from "lucide-react";
import { getLessonById } from "@/features/probability/utils/lessonHelpers";
import { CaseCard } from "../phase02/components/CaseCard";
import { CourseLayout2 } from "../phase02/components/CourseLayout2";
import { FormulaCard } from "../phase02/components/FormulaCard";
import { KnowledgeBlockView } from "../phase02/components/KnowledgeBlockView";
import { QuizBlock } from "../phase02/components/QuizBlock";
import { RichText } from "../phase02/components/RichText";
import { SectionCard } from "../phase02/components/SectionCard";
import { SummaryCards } from "../phase02/components/SummaryCards";
import { DataTable } from "../phase03/components/DataTable";
import { DerivationCard } from "../phase03/components/DerivationCard";
import { ThinkReveal } from "../phase09/components/ThinkReveal";
import { RelationNav10 } from "./components/RelationNav10";
import { StageSidebar10 } from "./components/StageSidebar10";
import { getPhase10Lesson } from "./data";
import { LessonInteractive10 } from "./interactive/LessonInteractive10";
import { PHASE10_LESSON_IDS, PHASE10_NEXT, PHASE10_STAGE_TITLE, PHASE10_TOC } from "./types";
import { Phase10Figure } from "./visuals/Phase10Figure";

interface CourseView10Props {
  lessonId: number;
}

/**
 * 第 51—55 课（二维随机变量、联合分布列、联合分布函数、边缘分布、条件分布）的统一页面。
 * 按 12 步教学顺序渲染：现实场景 → 实际问题 → 具体数据 → 数学问题 → 概念 → 推导 → 代入计算 →
 * 图表 → 互动实验 → 现实应用 → 课堂练习 → 总结与下一课。
 */
export function CourseView10({ lessonId }: CourseView10Props) {
  const content = getPhase10Lesson(lessonId);

  if (!content) {
    return null;
  }

  const nextLesson = getLessonById(content.id + 1);
  const isLast = content.id === PHASE10_LESSON_IDS[PHASE10_LESSON_IDS.length - 1];
  const nextStageFirst = getLessonById(PHASE10_NEXT.id);

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE10_STAGE_TITLE}
      stageLessonIds={[...PHASE10_LESSON_IDS]}
      toc={PHASE10_TOC}
      sidebar={<StageSidebar10 lessonId={content.id} />}
    >
      <SectionCard id="scenario" index={1} title="现实场景">
        <div className="flex gap-3 rounded-xl bg-[#EFF6FF] p-4">
          <Lightbulb className="mt-1 h-5 w-5 shrink-0 text-[#2563EB]" />
          <p className="text-[15px] leading-7 text-[#0F172A]">
            <RichText text={content.intro.scenario} />
          </p>
        </div>
      </SectionCard>

      <SectionCard id="question" index={2} title="实际问题">
        <ThinkReveal question={content.intro.question} thinking={content.intro.thinking} reveal={content.intro.reveal} />
      </SectionCard>

      <SectionCard id="data" index={3} title="具体数据">
        <div className="space-y-5">
          {content.data.tables.map((table) => (
            <DataTable key={table.title} table={table} />
          ))}
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="mb-2 text-sm font-semibold text-[#1D4ED8]">从数据中观察到什么</p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#1E3A8A]">
              {content.data.observations.map((item, index) => (
                <li key={index}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>

      <SectionCard id="analysis" index={4} title="数学问题分析：数据背后的数学问题">
        <div className="space-y-4">
          <ol className="space-y-2">
            {content.analysis.problems.map((problem, index) => (
              <li key={index} className="flex gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <span className="text-[15px] leading-7 text-[#1E3A8A]">
                  <RichText text={problem} />
                </span>
              </li>
            ))}
          </ol>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="mb-2 text-sm font-semibold text-[#0F172A]">原因分析</p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#334155]">
              {content.analysis.reasons.map((reason, index) => (
                <li key={index}>
                  <RichText text={reason} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>

      <SectionCard id="knowledge" index={5} title="零基础概念讲解">
        <div className="space-y-4">
          {content.knowledge.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="derivation" index={6} title="逐步推导：一步一步得到公式">
        <div className="space-y-4">
          {content.derivations.map((derivation, index) => (
            <DerivationCard key={derivation.title} derivation={derivation} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="formula" index={7} title="代入实际数据计算">
        <div className="space-y-4">
          {content.formulas.map((formula, index) => (
            <FormulaCard key={formula.title} formula={formula} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="figures" index={8} title="图表展示">
        <div className="space-y-5">
          {content.figures.map((figure, index) => (
            <Phase10Figure key={figure.id} figure={figure} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="interactive" index={9} title={content.interactive.title}>
        <div className="space-y-3">
          <p className="text-sm leading-7 text-[#475569]">
            <RichText text={content.interactive.description} />
          </p>
          <LessonInteractive10 id={content.interactive.id} />
        </div>
      </SectionCard>

      <SectionCard id="cases" index={10} title="现实应用">
        <div className="space-y-4">
          {content.cases.map((item, index) => (
            <CaseCard key={item.title} item={item} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="exercises" index={11} title="课堂练习（3 题，由易到难）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={12} title="本课总结与下一课">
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
            <div className="flex flex-wrap gap-3">
              {nextLesson ? (
                <Link
                  href={nextLesson.route}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
                >
                  前往下一课：第 {nextLesson.id} 课 {nextLesson.title}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
              {isLast && nextStageFirst ? (
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-sm font-medium text-[#2563EB]">
                  本阶段后续：第 {nextStageFirst.id} 课起（{PHASE10_NEXT.title}）
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </SectionCard>

      <RelationNav10 lessonId={content.id} />
    </CourseLayout2>
  );
}
