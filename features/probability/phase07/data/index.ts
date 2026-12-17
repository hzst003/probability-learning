import type { Phase07LessonContent } from "../types";
import { lesson36 } from "./lesson36";
import { lesson37 } from "./lesson37";
import { lesson38 } from "./lesson38";
import { lesson39 } from "./lesson39";
import { lesson40 } from "./lesson40";

export const phase07Lessons: Phase07LessonContent[] = [lesson36, lesson37, lesson38, lesson39, lesson40];

export function getPhase07Lesson(id: number): Phase07LessonContent | undefined {
  return phase07Lessons.find((lesson) => lesson.id === id);
}

export function isPhase07LessonId(id: number): boolean {
  return phase07Lessons.some((lesson) => lesson.id === id);
}
