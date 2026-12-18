import type { Phase13LessonContent } from "../types";
import { lesson66 } from "./lesson66";
import { lesson67 } from "./lesson67";
import { lesson68 } from "./lesson68";
import { lesson69 } from "./lesson69";
import { lesson70 } from "./lesson70";

export const phase13Lessons: Phase13LessonContent[] = [lesson66, lesson67, lesson68, lesson69, lesson70];

export function getPhase13Lesson(id: number): Phase13LessonContent | undefined {
  return phase13Lessons.find((lesson) => lesson.id === id);
}

export function isPhase13LessonId(id: number): boolean {
  return phase13Lessons.some((lesson) => lesson.id === id);
}
