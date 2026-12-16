import type { Phase02LessonContent } from "../types";
import { lesson11 } from "./lesson11";
import { lesson12 } from "./lesson12";
import { lesson13 } from "./lesson13";
import { lesson14 } from "./lesson14";
import { lesson15 } from "./lesson15";

export const phase02Lessons: Phase02LessonContent[] = [
  lesson11,
  lesson12,
  lesson13,
  lesson14,
  lesson15,
];

export function getPhase02Lesson(id: number): Phase02LessonContent | undefined {
  return phase02Lessons.find((lesson) => lesson.id === id);
}

export function isPhase02LessonId(id: number): boolean {
  return phase02Lessons.some((lesson) => lesson.id === id);
}
