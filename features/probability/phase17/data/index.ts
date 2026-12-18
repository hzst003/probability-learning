import type { Phase17LessonContent } from "../types";
import { lesson86 } from "./lesson86";
import { lesson87 } from "./lesson87";
import { lesson88 } from "./lesson88";
import { lesson89 } from "./lesson89";
import { lesson90 } from "./lesson90";

export const phase17Lessons: Phase17LessonContent[] = [lesson86, lesson87, lesson88, lesson89, lesson90];

export function getPhase17Lesson(id: number): Phase17LessonContent | undefined {
  return phase17Lessons.find((lesson) => lesson.id === id);
}

export function isPhase17LessonId(id: number): boolean {
  return phase17Lessons.some((lesson) => lesson.id === id);
}
