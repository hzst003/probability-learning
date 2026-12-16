export interface Stage {
  id: number;
  title: string;
  description: string;
  startLesson: number;
  endLesson: number;
}

export interface Lesson {
  id: number;
  stageId: number;
  title: string;
  subtitle: string;
  realProblem: string;
  knowledgePoints: string[];
  route: string;
}

export type LessonSectionKey =
  | "realProblem"
  | "mathQuestion"
  | "mathPrinciple"
  | "formulaDerivation"
  | "experiment"
  | "application";

export const LESSON_SECTION_COUNT = 6;
