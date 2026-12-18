import Link from "next/link";
import { ArrowRight, CheckCircle2, Lightbulb, Target } from "lucide-react";
import { getLessonById } from "@/features/probability/utils/lessonHelpers";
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
import { RelationNav15 } from "./components/RelationNav15";
import { StageSidebar15 } from "./components/StageSidebar15";
import { getPhase15Lesson } from "./data";
import { LessonInteractive15 } from "./interactive/LessonInteractive15";
import { PHASE15_LESSON_IDS, PHASE15_NEXT, PHASE15_STAGE_TITLE, PHASE15_TOC } from "./types";
import { Phase15Figure } from "./visuals/Phase15Figure";

interface CourseView15Props {
  lessonId: number;
}

/** 第 76—80 课（数理统计基础：参数估计与假设检验）统一页面 */
export function CourseView15({ lessonId }: CourseView15Props) {
  const content = getPhase15Lesson(lessonId);

  if (!content) {
    return null;
  }

  const nextLesson = getLessonById(content.id + 1);
  const isLast = content.id === PHASE15_LESSON_IDS[PHASE15_LESSON_IDS.length - 1];

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE15_STAGE_TITLE}
      stageLessonIds={[...PHASE15_LESSON_IDS]}
      toc={PHASE15_TOC}
      sidebar={<StageSidebar15 lessonId={content.id} />}
    >
      <SectionCard id="scenario" index={1} title="现实生产问题">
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

      <SectionCard id="goals" index={2} title="本课学习目标">
        <ul className="grid gap-2 sm:grid-cols-2">
          {content.goals.map((goal) => (
            <li key={goal} className="flex gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm leading-7 text-[#334155]">
              <Target className="mt-1 h-4 w-4 shrink-0 text-[#2563EB]" />
              <RichText text={goal} />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard id="knowledge" index={3} title="基础概念">
        <div className="space-y-4">
          {content.knowledge.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="formula" index={4} title="公式讲解（每个符号都有解释，并配数字案例）">
        <div className="space-y-4">
          {content.formulas.map((formula, index) => (
            <FormulaCard key={formula.title} formula={formula} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="derivation" index={5} title="公式逐步推导">
        <div className="space-y-4">
          {content.derivations.map((derivation, index) => (
            <DerivationCard key={derivation.title} derivation={derivation} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="data" index={6} title="真实数字计算案例">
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

      <SectionCard id="figures" index={7} title="动态可视化">
        <div className="space-y-5">
          {content.figures.map((figure, index) => (
            <Phase15Figure key={figure.id} figure={figure} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="interactive" index={8} title={`交互实验：${content.interactive.title}`}>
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
          <LessonInteractive15 id={content.interactive.id} />
        </div>
      </SectionCard>

      <SectionCard id="analysis" index={9} title="实验结果分析">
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

      <SectionCard id="exercises" index={10} title="练习题（3 题，由易到难）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={11} title="本课总结">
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
              {isLast ? (
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-sm font-medium text-[#2563EB]">
                  下一阶段：第 {PHASE15_NEXT.id} 课（{PHASE15_NEXT.title}）
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </SectionCard>

      <RelationNav15 lessonId={content.id} />
    </CourseLayout2>
  );
}
