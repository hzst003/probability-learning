import type { Phase14LessonContent } from "../types";
import { lesson71 } from "./lesson71";
import { lesson72 } from "./lesson72";
import { lesson73 } from "./lesson73";
import { lesson74 } from "./lesson74";
import { lesson75 } from "./lesson75";

export const phase14Lessons: Phase14LessonContent[] = [lesson71, lesson72, lesson73, lesson74, lesson75];

export function getPhase14Lesson(id: number): Phase14LessonContent | undefined {
  return phase14Lessons.find((lesson) => lesson.id === id);
}

export function isPhase14LessonId(id: number): boolean {
  return phase14Lessons.some((lesson) => lesson.id === id);
}
