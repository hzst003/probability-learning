import type { Phase03LessonContent } from "../types";
import { lesson16 } from "./lesson16";
import { lesson17 } from "./lesson17";
import { lesson18 } from "./lesson18";
import { lesson19 } from "./lesson19";
import { lesson20 } from "./lesson20";

export const phase03Lessons: Phase03LessonContent[] = [
  lesson16,
  lesson17,
  lesson18,
  lesson19,
  lesson20,
];

export function getPhase03Lesson(id: number): Phase03LessonContent | undefined {
  return phase03Lessons.find((lesson) => lesson.id === id);
}

export function isPhase03LessonId(id: number): boolean {
  return phase03Lessons.some((lesson) => lesson.id === id);
}
