import type { Phase05LessonContent } from "../types";
import { lesson26 } from "./lesson26";
import { lesson27 } from "./lesson27";
import { lesson28 } from "./lesson28";
import { lesson29 } from "./lesson29";
import { lesson30 } from "./lesson30";

export const phase05Lessons: Phase05LessonContent[] = [lesson26, lesson27, lesson28, lesson29, lesson30];

export function getPhase05Lesson(id: number): Phase05LessonContent | undefined {
  return phase05Lessons.find((lesson) => lesson.id === id);
}

export function isPhase05LessonId(id: number): boolean {
  return phase05Lessons.some((lesson) => lesson.id === id);
}
