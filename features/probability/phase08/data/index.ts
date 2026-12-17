import type { Phase08LessonContent } from "../types";
import { lesson41 } from "./lesson41";
import { lesson42 } from "./lesson42";
import { lesson43 } from "./lesson43";
import { lesson44 } from "./lesson44";
import { lesson45 } from "./lesson45";

export const phase08Lessons: Phase08LessonContent[] = [lesson41, lesson42, lesson43, lesson44, lesson45];

export function getPhase08Lesson(id: number): Phase08LessonContent | undefined {
  return phase08Lessons.find((lesson) => lesson.id === id);
}

export function isPhase08LessonId(id: number): boolean {
  return phase08Lessons.some((lesson) => lesson.id === id);
}
