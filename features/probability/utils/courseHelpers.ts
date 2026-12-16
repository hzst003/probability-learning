import { lessons } from "../data/lessons";
import { stages } from "../data/stages";
import { LESSON_SECTION_COUNT } from "../types";
import type { Lesson, Stage } from "../types";

export function getTotalLessonCount(): number {
  return lessons.length;
}

export function getTotalStageCount(): number {
  return stages.length;
}

export function getLessonSectionCount(): number {
  return LESSON_SECTION_COUNT;
}

export function getCourseStatistics() {
  return {
    totalLessons: getTotalLessonCount(),
    totalStages: getTotalStageCount(),
    lessonSections: getLessonSectionCount(),
  };
}

export function getLessonsByStage(stageId: number): Lesson[] {
  return lessons.filter((lesson) => lesson.stageId === stageId);
}

export function getStageLessonCount(stage: Stage): number {
  return stage.endLesson - stage.startLesson + 1;
}

export function filterLessons(options: {
  query?: string;
  stageId?: number | null;
}): Lesson[] {
  const normalizedQuery = options.query?.trim().toLowerCase() ?? "";
  const stageId = options.stageId ?? null;

  return lessons.filter((lesson) => {
    if (stageId !== null && lesson.stageId !== stageId) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const paddedId = String(lesson.id).padStart(2, "0");
    const numericId = String(lesson.id);
    const haystack = [
      lesson.title,
      lesson.subtitle,
      lesson.realProblem,
      paddedId,
      numericId,
      `第${paddedId}课`,
      `第${numericId}课`,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function validateCourseData(): {
  ok: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  if (lessons.length !== 100) {
    issues.push(`课程数量应为 100，实际为 ${lessons.length}`);
  }

  if (stages.length !== 10) {
    issues.push(`阶段数量应为 10，实际为 ${stages.length}`);
  }

  const ids = lessons.map((lesson) => lesson.id);
  const uniqueIds = new Set(ids);
  if (uniqueIds.size !== ids.length) {
    issues.push("存在重复课程 ID");
  }

  for (let expected = 1; expected <= 100; expected += 1) {
    if (!uniqueIds.has(expected)) {
      issues.push(`缺少课程 ID ${expected}`);
    }
  }

  for (const lesson of lessons) {
    if (!stages.some((stage) => stage.id === lesson.stageId)) {
      issues.push(`课程 ${lesson.id} 关联了不存在的阶段 ${lesson.stageId}`);
    }
    if (lesson.knowledgePoints.length < 3) {
      issues.push(`课程 ${lesson.id} 的知识点少于 3 个`);
    }
    const expectedRoute = `/probability/lesson/${String(lesson.id).padStart(2, "0")}`;
    if (lesson.route !== expectedRoute) {
      issues.push(`课程 ${lesson.id} 的路由不正确`);
    }
  }

  return { ok: issues.length === 0, issues };
}
