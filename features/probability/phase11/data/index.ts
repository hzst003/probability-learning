import type { Phase11LessonContent } from "../types";
import { lesson56 } from "./lesson56";
import { lesson57 } from "./lesson57";
import { lesson58 } from "./lesson58";
import { lesson59 } from "./lesson59";
import { lesson60 } from "./lesson60";

export const phase11Lessons: Phase11LessonContent[] = [lesson56, lesson57, lesson58, lesson59, lesson60];

export function getPhase11Lesson(id: number): Phase11LessonContent | undefined {
  return phase11Lessons.find((lesson) => lesson.id === id);
}

export function isPhase11LessonId(id: number): boolean {
  return phase11Lessons.some((lesson) => lesson.id === id);
}
