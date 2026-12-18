import type { Phase16LessonContent } from "../types";
import { lesson81 } from "./lesson81";
import { lesson82 } from "./lesson82";
import { lesson83 } from "./lesson83";
import { lesson84 } from "./lesson84";
import { lesson85 } from "./lesson85";

export const phase16Lessons: Phase16LessonContent[] = [lesson81, lesson82, lesson83, lesson84, lesson85];

export function getPhase16Lesson(id: number): Phase16LessonContent | undefined {
  return phase16Lessons.find((lesson) => lesson.id === id);
}

export function isPhase16LessonId(id: number): boolean {
  return phase16Lessons.some((lesson) => lesson.id === id);
}
