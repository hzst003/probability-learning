import type { Phase18LessonContent } from "../types";
import { lesson91 } from "./lesson91";
import { lesson92 } from "./lesson92";
import { lesson93 } from "./lesson93";
import { lesson94 } from "./lesson94";
import { lesson95 } from "./lesson95";

export const phase18Lessons: Phase18LessonContent[] = [lesson91, lesson92, lesson93, lesson94, lesson95];

export function getPhase18Lesson(id: number): Phase18LessonContent | undefined {
  return phase18Lessons.find((lesson) => lesson.id === id);
}

export function isPhase18LessonId(id: number): boolean {
  return phase18Lessons.some((lesson) => lesson.id === id);
}
