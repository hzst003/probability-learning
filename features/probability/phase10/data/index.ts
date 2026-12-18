import type { Phase10LessonContent } from "../types";
import { lesson51 } from "./lesson51";
import { lesson52 } from "./lesson52";
import { lesson53 } from "./lesson53";
import { lesson54 } from "./lesson54";
import { lesson55 } from "./lesson55";

export const phase10Lessons: Phase10LessonContent[] = [lesson51, lesson52, lesson53, lesson54, lesson55];

export function getPhase10Lesson(id: number): Phase10LessonContent | undefined {
  return phase10Lessons.find((lesson) => lesson.id === id);
}

export function isPhase10LessonId(id: number): boolean {
  return phase10Lessons.some((lesson) => lesson.id === id);
}
