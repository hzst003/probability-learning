import type { Phase19LessonContent } from "../types";
import { lesson96 } from "./lesson96";
import { lesson97 } from "./lesson97";
import { lesson98 } from "./lesson98";
import { lesson99 } from "./lesson99";
import { lesson100 } from "./lesson100";

export const phase19Lessons: Phase19LessonContent[] = [lesson96, lesson97, lesson98, lesson99, lesson100];

export function getPhase19Lesson(id: number): Phase19LessonContent | undefined {
  return phase19Lessons.find((lesson) => lesson.id === id);
}

export function isPhase19LessonId(id: number): boolean {
  return phase19Lessons.some((lesson) => lesson.id === id);
}
