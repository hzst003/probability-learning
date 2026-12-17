import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getLessonById } from "@/features/probability/utils/lessonHelpers";
import { stages } from "@/features/probability/data/stages";
import { CaseCard } from "../phase02/components/CaseCard";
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
import { RelationNav8 } from "./components/RelationNav8";
import { StageSidebar8 } from "./components/StageSidebar8";
import { getPhase08Lesson } from "./data";
import { LessonInteractive8 } from "./interactive/LessonInteractive8";
import { PHASE08_LESSON_IDS, PHASE08_STAGE_TITLE, PHASE08_TOC } from "./types";
import { Phase08Figure } from "./visuals/Phase08Figure";

interface CourseView8Props {
  lessonId: number;
}

/** 第 41—45 课（数学期望、方差、标准差）的统一页面：先提出真实问题，再引入数学模型，按 11 步教学顺序渲染 */
export function CourseView8({ lessonId }: CourseView8Props) {
  const content = getPhase08Lesson(lessonId);

  if (!content) {
    return null;
  }

  const nextLesson = getLessonById(content.id + 1);
  const isLast = content.id === PHASE08_LESSON_IDS[PHASE08_LESSON_IDS.length - 1];
  const nextStage = stages.find((stage) => stage.id === 6);
  const nextStageFirst = nextStage ? getLessonById(nextStage.startLesson) : undefined;

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE08_STAGE_TITLE}
      stageLessonIds={[...PHASE08_LESSON_IDS]}
      toc={PHASE08_TOC}
      sidebar={<StageSidebar8 lessonId={content.id} />}
    >
      <SectionCard id="intro" index={1} title="现实问题">
        <IntroCard intro={content.intro} />
      </SectionCard>

      <SectionCard id="analysis" index={2} title="问题分析：为什么会出现这个问题？">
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

      <SectionCard id="data" index={3} title="数据观察">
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

      <SectionCard id="knowledge" index={4} title="知识讲解（从零开始）">
        <div className="space-y-4">
          {content.knowledge.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="formula" index={5} title="公式推导：一步一步得到公式">
        <div className="space-y-4">
          {content.derivations.map((derivation, index) => (
            <DerivationCard key={derivation.title} derivation={derivation} index={index + 1} />
          ))}
          {content.formulas.map((formula, index) => (
            <FormulaCard key={formula.title} formula={formula} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="figures" index={6} title="图形可视化">
        <div className="space-y-5">
          {content.figures.map((figure, index) => (
            <Phase08Figure key={figure.id} figure={figure} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="interactive" index={7} title={content.interactive.title}>
        <div className="space-y-3">
          <p className="text-sm leading-7 text-[#475569]">
            <RichText text={content.interactive.description} />
          </p>
          <LessonInteractive8 id={content.interactive.id} />
        </div>
      </SectionCard>

      <SectionCard id="cases" index={8} title="实际应用">
        <div className="space-y-4">
          {content.cases.map((item, index) => (
            <CaseCard key={item.title} item={item} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="exercises" index={9} title="课堂练习（3 题，由易到难）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={10} title="本课总结">
        <SummaryCards summary={content.summary} />
      </SectionCard>

      <SectionCard id="next" index={11} title="下一课">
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
            {isLast && nextStage && nextStageFirst ? (
              <Link
                href={nextStageFirst.route}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
              >
                下一阶段入口：阶段 {nextStage.id}「{nextStage.title}」（第 {nextStageFirst.id} 课起）
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
        </div>
      </SectionCard>

      <RelationNav8 lessonId={content.id} />
    </CourseLayout2>
  );
}
