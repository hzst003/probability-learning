import { CaseCard } from "./components/CaseCard";
import { ComparisonTable } from "./components/ComparisonTable";
import { CourseLayout2 } from "./components/CourseLayout2";
import { FormulaCard } from "./components/FormulaCard";
import { IntroCard } from "./components/IntroCard";
import { KnowledgeBlockView } from "./components/KnowledgeBlockView";
import { QuizBlock } from "./components/QuizBlock";
import { SectionCard } from "./components/SectionCard";
import { SummaryCards } from "./components/SummaryCards";
import { getPhase02Lesson } from "./data";
import { LessonInteractive } from "./interactive/LessonInteractive";

interface CourseView2Props {
  lessonId: number;
}

export function CourseView2({ lessonId }: CourseView2Props) {
  const content = getPhase02Lesson(lessonId);

  if (!content) {
    return null;
  }

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
    >
      <SectionCard id="intro" index={1} title="真实问题导入">
        <IntroCard intro={content.intro} />
      </SectionCard>

      <SectionCard id="knowledge" index={2} title="知识讲解">
        <div className="space-y-4">
          {content.knowledge.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="interactive" index={3} title={content.interactive.title}>
        <p className="text-sm text-[#475569]">{content.interactive.description}</p>
        <LessonInteractive id={content.interactive.id} />
      </SectionCard>

      <SectionCard id="formula" index={4} title="数学公式">
        <div className="space-y-4">
          {content.formulas.map((formula, index) => (
            <FormulaCard key={formula.title} formula={formula} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="cases" index={5} title="实际案例">
        <div className="space-y-4">
          {content.cases.map((item, index) => (
            <CaseCard key={item.title} item={item} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="comparison" index={6} title="知识对比">
        <ComparisonTable data={content.comparison} />
      </SectionCard>

      <SectionCard id="exercises" index={7} title="课后练习（5 题）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={8} title="本课总结">
        <SummaryCards summary={content.summary} />
      </SectionCard>
    </CourseLayout2>
  );
}
