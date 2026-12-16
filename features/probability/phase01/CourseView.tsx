import { Lightbulb } from "lucide-react";
import { CourseLayout } from "./components/CourseLayout";
import { ExampleCard } from "./components/ExampleCard";
import { ExerciseBlock } from "./components/ExerciseBlock";
import { FormulaBlock } from "./components/FormulaBlock";
import { KnowledgeCard } from "./components/KnowledgeCard";
import { Section } from "./components/Section";
import { SummaryCard } from "./components/SummaryCard";
import { getPhase01Lesson } from "./data";
import { LessonVisual } from "./visuals";

interface CourseViewProps {
  lessonId: number;
}

export function CourseView({ lessonId }: CourseViewProps) {
  const content = getPhase01Lesson(lessonId);

  if (!content) {
    return null;
  }

  return (
    <CourseLayout lessonId={content.id} title={content.title} toc={content.toc}>
      <Section id="real-problem" index={1} title="现实问题">
        <div className="flex gap-3 rounded-xl bg-[#EFF6FF] p-4">
          <Lightbulb className="mt-1 h-5 w-5 shrink-0 text-[#2563EB]" />
          <div className="space-y-2">
            <p className="font-medium text-[#0F172A]">{content.realProblem.question}</p>
            <p className="text-sm leading-7 text-[#475569]">
              {content.realProblem.context}
            </p>
          </div>
        </div>
      </Section>

      <Section id="problem-analysis" index={2} title="问题分析">
        <p>{content.problemAnalysis.lead}</p>
        <ul className="list-disc space-y-2 pl-5">
          {content.problemAnalysis.questions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <Section id="concepts" index={3} title="基础概念">
        <KnowledgeCard concepts={content.concepts} />
      </Section>

      <Section id="worked-example" index={4} title="具体数字案例">
        <ExampleCard example={content.workedExample} />
      </Section>

      <Section id="visual" index={5} title="图形解释">
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4">
          <LessonVisual visualId={content.visualId} />
        </div>
        <p className="text-sm text-[#64748B]">{content.visualCaption}</p>
      </Section>

      <Section id="formula" index={6} title="数学公式">
        <FormulaBlock formula={content.formula} />
      </Section>

      <Section id="applications" index={7} title="生活与生产应用">
        <ul className="list-disc space-y-2 pl-5">
          {content.applications.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <Section id="summary" index={8} title="本课总结">
        <SummaryCard points={content.summary} />
      </Section>

      <Section id="exercises" index={9} title="课后练习">
        <ExerciseBlock exercises={content.exercises} />
      </Section>
    </CourseLayout>
  );
}
