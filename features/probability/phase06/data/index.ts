import type { Phase06LessonContent } from "../types";
import { lesson31 } from "./lesson31";
import { lesson32 } from "./lesson32";
import { lesson33 } from "./lesson33";
import { lesson34 } from "./lesson34";
import { lesson35 } from "./lesson35";

export const phase06Lessons: Phase06LessonContent[] = [lesson31, lesson32, lesson33, lesson34, lesson35];

export function getPhase06Lesson(id: number): Phase06LessonContent | undefined {
  return phase06Lessons.find((lesson) => lesson.id === id);
}

export function isPhase06LessonId(id: number): boolean {
  return phase06Lessons.some((lesson) => lesson.id === id);
}
