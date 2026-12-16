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
import { DataTable } from "./components/DataTable";
import { DerivationCard } from "./components/DerivationCard";
import { getPhase03Lesson } from "./data";
import { LessonInteractive3 } from "./interactive/LessonInteractive3";
import { PHASE03_LESSON_IDS, PHASE03_STAGE_TITLE, PHASE03_TOC } from "./types";
import { LessonFigure } from "./visuals/LessonFigure";

interface CourseView3Props {
  lessonId: number;
}

/** 第 16—20 课（阶段三：条件概率与概率计算）的统一页面 */
export function CourseView3({ lessonId }: CourseView3Props) {
  const content = getPhase03Lesson(lessonId);

  if (!content) {
    return null;
  }

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE03_STAGE_TITLE}
      stageLessonIds={[...PHASE03_LESSON_IDS]}
      toc={PHASE03_TOC}
    >
      <SectionCard id="intro" index={1} title="真实问题导入">
        <IntroCard intro={content.intro} />
      </SectionCard>

      <SectionCard id="data" index={2} title="数据展示">
        <div className="space-y-5">
          {content.data.tables.map((table) => (
            <DataTable key={table.title} table={table} />
          ))}
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <p className="mb-2 text-sm font-semibold text-[#1D4ED8]">分析数据之间的关系</p>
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

      <SectionCard id="knowledge" index={3} title="知识讲解">
        <div className="space-y-4">
          {content.knowledge.map((block, index) => (
            <KnowledgeBlockView key={block.id} block={block} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="figures" index={4} title="图形辅助">
        <div className="space-y-5">
          {content.figures.map((figure, index) => (
            <LessonFigure key={figure.id} figure={figure} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="formula" index={5} title="公式推导与计算">
        <div className="space-y-4">
          {content.derivations.map((derivation, index) => (
            <DerivationCard key={derivation.title} derivation={derivation} index={index + 1} />
          ))}
          {content.formulas.map((formula, index) => (
            <FormulaCard key={formula.title} formula={formula} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="interactive" index={6} title={content.interactive.title}>
        <p className="text-sm text-[#475569]">{content.interactive.description}</p>
        <LessonInteractive3 id={content.interactive.id} />
      </SectionCard>

      <SectionCard id="cases" index={7} title="实际案例">
        <div className="space-y-4">
          {content.cases.map((item, index) => (
            <CaseCard key={item.title} item={item} index={index + 1} />
          ))}
        </div>
      </SectionCard>

      <SectionCard id="comparison" index={8} title="知识对比">
        <ComparisonTable data={content.comparison} />
      </SectionCard>

      <SectionCard id="exercises" index={9} title="课后练习（5 题）">
        <QuizBlock exercises={content.exercises} />
      </SectionCard>

      <SectionCard id="summary" index={10} title="本课总结">
        <SummaryCards summary={content.summary} />
      </SectionCard>
    </CourseLayout2>
  );
}
