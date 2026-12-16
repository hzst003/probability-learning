import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getLessonById } from "@/features/probability/utils/lessonHelpers";
import { CaseCard } from "../phase02/components/CaseCard";
import { ComparisonTable } from "../phase02/components/ComparisonTable";
import { CourseLayout2 } from "../phase02/components/CourseLayout2";
import { FormulaCard } from "../phase02/components/FormulaCard";
import { IntroCard } from "../phase02/components/IntroCard";
import { KnowledgeBlockView } from "../phase02/components/KnowledgeBlockView";
import { QuizBlock } from "../phase02/components/QuizBlock";
import { RichText } from "../phase02/components/RichText";
import { SectionCard } from "../phase02/components/SectionCard";
import { SummaryCards } from "../phase02/components/SummaryCards";
import { DataTable } from "../phase03/components/DataTable";
import { DerivationCard } from "../phase03/components/DerivationCard";
import { RelationNav } from "./components/RelationNav";
import { StageSidebar4 } from "./components/StageSidebar4";
import { getPhase04Lesson } from "./data";
import { LessonInteractive4 } from "./interactive/LessonInteractive4";
import { PHASE04_LESSON_IDS, PHASE04_STAGE_TITLE, PHASE04_TOC } from "./types";
import { Phase04Figure, Phase04InlineFigure } from "./visuals/Phase04Figure";

interface CourseView4Props {
  lessonId: number;
}

/** 第 21—25 课（阶段三前半：随机变量与离散分布）的统一页面，按 12 步教学顺序渲染 */
export function CourseView4({ lessonId }: CourseView4Props) {
  const content = getPhase04Lesson(lessonId);

  if (!content) {
    return null;
  }

  const nextLesson = getLessonById(content.id + 1);

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE04_STAGE_TITLE}
      stageLessonIds={[...PHASE04_LESSON_IDS]}
      toc={PHASE04_TOC}
      sidebar={<StageSidebar4 lessonId={content.id} />}
    >
      <SectionCard id="intro" index={1} title="现实生活问题">
        <IntroCard intro={content.intro} />
      </SectionCard>

      <SectionCard id="problems" index={2} title="提出需要解决的问题">
        <ol className="space-y-2">
          {content.problems.map((problem, index) => (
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
      </SectionCard>

      <SectionCard id="data" index={3} title="观察实际数据">
        <div className="space-y-5">
          {content.data.tables.map((table) => (
            <DataTable key={table.title} table={table} />
          ))}
          <Phase04InlineFigure id={content.data.figure} />
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="mb-2 text-sm font-semibold text-[#1D4ED8]">从数据中观察到什么</p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#1E3A8A]">
              {content.data.analysis.map((item, index) => (
                <li key={index}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>

      <SectionCard id="concepts" index={4} title="引入数学概念">
        <div className="space-y-4">
          {content.concepts.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="basics" index={5} title="从零基础解释">
        <div className="space-y-4">
          {content.basics.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
          {content.comparison ? <ComparisonTable data={content.comparison} /> : null}
        </div>
      </SectionCard>

      <SectionCard id="formula" index={6} title="数学公式推导">
        <div className="space-y-4">
          {content.derivations.map((derivation, index) => (
            <DerivationCard key={derivation.title} derivation={derivation} index={index + 1} />
          ))}
          {content.formulas.map((formula, index) => (
            <FormulaCard key={formula.title} formula={formula} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="figures" index={7} title="图表可视化">
        <div className="space-y-5">
          {content.figures.map((figure, index) => (
            <Phase04Figure key={figure.id} figure={figure} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="interactive" index={8} title={content.interactive.title}>
        <p className="text-sm text-[#475569]">{content.interactive.description}</p>
        <LessonInteractive4 id={content.interactive.id} />
      </SectionCard>

      <SectionCard id="cases" index={9} title="现实生产应用">
        <div className="space-y-4">
          {content.cases.map((item, index) => (
            <CaseCard key={item.title} item={item} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="exercises" index={10} title="课堂练习（5 题）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={11} title="本课总结">
        <SummaryCards summary={content.summary} />
      </SectionCard>

      <SectionCard id="next" index={12} title="下一课预告">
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
              前往下一课
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>
      </SectionCard>

      <RelationNav lessonId={content.id} />
    </CourseLayout2>
  );
}
