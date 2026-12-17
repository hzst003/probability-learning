import type { Phase09LessonContent } from "../types";
import { lesson46 } from "./lesson46";
import { lesson47 } from "./lesson47";
import { lesson48 } from "./lesson48";
import { lesson49 } from "./lesson49";
import { lesson50 } from "./lesson50";

export const phase09Lessons: Phase09LessonContent[] = [lesson46, lesson47, lesson48, lesson49, lesson50];

export function getPhase09Lesson(id: number): Phase09LessonContent | undefined {
  return phase09Lessons.find((lesson) => lesson.id === id);
}

export function isPhase09LessonId(id: number): boolean {
  return phase09Lessons.some((lesson) => lesson.id === id);
}
