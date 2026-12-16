import type { Lesson, Stage } from "../types";
import { getAdjacentLessons } from "../utils/lessonHelpers";
import { ApplicationPanel } from "./ApplicationPanel";
import { ExperimentPanel } from "./ExperimentPanel";
import { FormulaDerivation } from "./FormulaDerivation";
import { LessonHeader } from "./LessonHeader";
import { LessonNavigation } from "./LessonNavigation";
import { MathPrinciple } from "./MathPrinciple";
import { MathQuestion } from "./MathQuestion";
import { RealProblem } from "./RealProblem";

interface LessonLayoutProps {
  lesson: Lesson;
  stage: Stage;
}

export function LessonLayout({ lesson, stage }: LessonLayoutProps) {
  const { previous, next } = getAdjacentLessons(lesson.id);

  return (
    <article className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-6 lg:px-8">
      <LessonHeader lesson={lesson} stage={stage} />

      <div className="mt-8 space-y-5">
        <RealProblem lesson={lesson} />
        <MathQuestion lesson={lesson} />
        <MathPrinciple lesson={lesson} />
        <FormulaDerivation lessonTitle={lesson.title} />
        <ExperimentPanel lessonTitle={lesson.title} />
        <ApplicationPanel lesson={lesson} />
      </div>

      <LessonNavigation previous={previous} next={next} />
    </article>
  );
}
