import type { Phase12LessonContent } from "../types";
import { lesson61 } from "./lesson61";
import { lesson62 } from "./lesson62";
import { lesson63 } from "./lesson63";
import { lesson64 } from "./lesson64";
import { lesson65 } from "./lesson65";

export const phase12Lessons: Phase12LessonContent[] = [lesson61, lesson62, lesson63, lesson64, lesson65];

export function getPhase12Lesson(id: number): Phase12LessonContent | undefined {
  return phase12Lessons.find((lesson) => lesson.id === id);
}

export function isPhase12LessonId(id: number): boolean {
  return phase12Lessons.some((lesson) => lesson.id === id);
}
