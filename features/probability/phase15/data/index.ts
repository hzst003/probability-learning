import type { Phase15LessonContent } from "../types";
import { lesson76 } from "./lesson76";
import { lesson77 } from "./lesson77";
import { lesson78 } from "./lesson78";
import { lesson79 } from "./lesson79";
import { lesson80 } from "./lesson80";

export const phase15Lessons: Phase15LessonContent[] = [lesson76, lesson77, lesson78, lesson79, lesson80];

export function getPhase15Lesson(id: number): Phase15LessonContent | undefined {
  return phase15Lessons.find((lesson) => lesson.id === id);
}

export function isPhase15LessonId(id: number): boolean {
  return phase15Lessons.some((lesson) => lesson.id === id);
}
