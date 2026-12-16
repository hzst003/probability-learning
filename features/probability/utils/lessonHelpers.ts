import { lessons } from "../data/lessons";
import { stages } from "../data/stages";
import type { Lesson, Stage } from "../types";

export function formatLessonId(id: number): string {
  return String(id).padStart(2, "0");
}

export function parseLessonId(raw: string): number | null {
  if (!/^\d{1,3}$/.test(raw)) {
    return null;
  }
  const id = Number.parseInt(raw, 10);
  if (!Number.isInteger(id) || id < 1 || id > 100) {
    return null;
  }
  return id;
}

export function getLessonById(id: number): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

export function getLessonByRouteId(routeId: string): Lesson | undefined {
  const id = parseLessonId(routeId);
  if (id === null) {
    return undefined;
  }
  return getLessonById(id);
}

export function getStageById(stageId: number): Stage | undefined {
  return stages.find((stage) => stage.id === stageId);
}

export function getStageForLesson(lesson: Lesson): Stage | undefined {
  return getStageById(lesson.stageId);
}

export function getAdjacentLessons(id: number): {
  previous: Lesson | undefined;
  next: Lesson | undefined;
} {
  return {
    previous: id > 1 ? getLessonById(id - 1) : undefined,
    next: id < 100 ? getLessonById(id + 1) : undefined,
  };
}

export function getLessonPositionLabel(id: number): string {
  return `第 ${formatLessonId(id)} 课 / 共 100 课`;
}

export function getAllLessonRouteParams(): { id: string }[] {
  return lessons.map((lesson) => ({ id: formatLessonId(lesson.id) }));
}
