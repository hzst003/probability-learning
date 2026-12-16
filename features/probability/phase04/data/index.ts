import type { Phase04LessonContent } from "../types";
import { lesson21 } from "./lesson21";
import { lesson22 } from "./lesson22";
import { lesson23 } from "./lesson23";
import { lesson24 } from "./lesson24";
import { lesson25 } from "./lesson25";

export const phase04Lessons: Phase04LessonContent[] = [
  lesson21,
  lesson22,
  lesson23,
  lesson24,
  lesson25,
];

export function getPhase04Lesson(id: number): Phase04LessonContent | undefined {
  return phase04Lessons.find((lesson) => lesson.id === id);
}

export function isPhase04LessonId(id: number): boolean {
  return phase04Lessons.some((lesson) => lesson.id === id);
}
