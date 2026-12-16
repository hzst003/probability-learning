import type { Phase01LessonContent } from "../types";
import { lesson01 } from "./lesson01";
import { lesson02 } from "./lesson02";
import { lesson03 } from "./lesson03";
import { lesson04 } from "./lesson04";
import { lesson05 } from "./lesson05";
import { lesson06 } from "./lesson06";
import { lesson07 } from "./lesson07";
import { lesson08 } from "./lesson08";
import { lesson09 } from "./lesson09";
import { lesson10 } from "./lesson10";

export const phase01Lessons: Phase01LessonContent[] = [
  lesson01,
  lesson02,
  lesson03,
  lesson04,
  lesson05,
  lesson06,
  lesson07,
  lesson08,
  lesson09,
  lesson10,
];

export function getPhase01Lesson(id: number): Phase01LessonContent | undefined {
  return phase01Lessons.find((lesson) => lesson.id === id);
}

export function isPhase01LessonId(id: number): boolean {
  return id >= 1 && id <= 10;
}
