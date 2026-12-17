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
import { RelationNav6 } from "./components/RelationNav6";
import { StageSidebar6 } from "./components/StageSidebar6";
import { getPhase06Lesson } from "./data";
import { LessonInteractive6 } from "./interactive/LessonInteractive6";
import { PHASE06_LESSON_IDS, PHASE06_STAGE_TITLE, PHASE06_TOC } from "./types";
import { Phase06Figure, Phase06InlineFigure } from "./visuals/Phase06Figure";

interface CourseView6Props {
  lessonId: number;
}

/** 第 31—35 课（连续型随机变量、概率密度、面积、均匀分布、指数分布）的统一页面：先提出真实问题，再引入数学模型，按 12 步教学顺序渲染 */
export function CourseView6({ lessonId }: CourseView6Props) {
  const content = getPhase06Lesson(lessonId);

  if (!content) {
    return null;
  }

  const nextLesson = getLessonById(content.id + 1);
  const titles = content.titles ?? {};
  const toc = PHASE06_TOC.map((item) => {
    if (item.id === "interactive" && content.interactives.length > 1) {
      return { ...item, label: "8 互动实验（两个）" };
    }
    return item;
  });

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE06_STAGE_TITLE}
      stageLessonIds={[...PHASE06_LESSON_IDS]}
      toc={toc}
      sidebar={<StageSidebar6 lessonId={content.id} />}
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

      <SectionCard id="data" index={3} title={titles.data ?? "观察实际数据"}>
        <div className="space-y-5">
          {content.data.tables.map((table) => (
            <DataTable key={table.title} table={table} />
          ))}
          <Phase06InlineFigure id={content.data.figure} />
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

      <SectionCard id="concepts" index={4} title={titles.concepts ?? "建立概率模型"}>
        <div className="space-y-4">
          {content.concepts.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="basics" index={5} title={titles.basics ?? "从零基础解释"}>
        <div className="space-y-4">
          {content.basics.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
          {content.comparison ? <ComparisonTable data={content.comparison} /> : null}
        </div>
      </SectionCard>

      <SectionCard id="formula" index={6} title={titles.formula ?? "数学公式推导"}>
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
            <Phase06Figure key={figure.id} figure={figure} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        id="interactive"
        index={8}
        title={content.interactives.length === 1 ? content.interactives[0].title : "互动实验"}
      >
        <div className="space-y-8">
          {content.interactives.map((interactive) => (
            <div key={interactive.id} className="space-y-3">
              {content.interactives.length > 1 ? (
                <h3 className="text-base font-semibold text-[#0F172A]">{interactive.title}</h3>
              ) : null}
              <p className="text-sm leading-7 text-[#475569]">{interactive.description}</p>
              <LessonInteractive6 id={interactive.id} />
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard id="cases" index={9} title={titles.cases ?? "现实生产应用"}>
        <div className="space-y-4">
          {content.cases.map((item, index) => (
            <CaseCard key={item.title} item={item} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="exercises" index={10} title="课堂练习（5 题）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={11} title={content.id === 35 ? "本课总结与阶段总结" : "本课总结"}>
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

      <RelationNav6 lessonId={content.id} />
    </CourseLayout2>
  );
}
