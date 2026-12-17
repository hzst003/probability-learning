import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LessonLayout } from "@/features/probability/components/LessonLayout";
import { CourseView as Phase01CourseView } from "@/features/probability/phase01/CourseView";
import { isPhase02LessonId } from "@/features/probability/phase02/data";
import { CourseView2 as Phase02CourseView } from "@/features/probability/phase02/CourseView2";
import { isPhase03LessonId } from "@/features/probability/phase03/data";
import { CourseView3 as Phase03CourseView } from "@/features/probability/phase03/CourseView3";
import { isPhase04LessonId } from "@/features/probability/phase04/data";
import { CourseView4 as Phase04CourseView } from "@/features/probability/phase04/CourseView4";
import { isPhase05LessonId } from "@/features/probability/phase05/data";
import { CourseView5 as Phase05CourseView } from "@/features/probability/phase05/CourseView5";
import { isPhase06LessonId } from "@/features/probability/phase06/data";
import { CourseView6 as Phase06CourseView } from "@/features/probability/phase06/CourseView6";
import { isPhase07LessonId } from "@/features/probability/phase07/data";
import { CourseView7 as Phase07CourseView } from "@/features/probability/phase07/CourseView7";
import { isPhase08LessonId } from "@/features/probability/phase08/data";
import { CourseView8 as Phase08CourseView } from "@/features/probability/phase08/CourseView8";
import { isPhase09LessonId } from "@/features/probability/phase09/data";
import { CourseView9 as Phase09CourseView } from "@/features/probability/phase09/CourseView9";
import {
  formatLessonId,
  getAllLessonRouteParams,
  getLessonByRouteId,
  getStageForLesson,
} from "@/features/probability/utils/lessonHelpers";

interface LessonPageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return getAllLessonRouteParams();
}

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { id } = await params;
  const lesson = getLessonByRouteId(id);

  if (!lesson) {
    return {
      title: "课程未找到",
    };
  }

  return {
    title: `第 ${formatLessonId(lesson.id)} 课：${lesson.title}`,
    description: lesson.realProblem,
  };
}

function LessonFallback() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-4 py-16 sm:px-6 lg:px-8">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-[#E2E8F0]" />
      <div className="mt-6 h-10 w-2/3 animate-pulse rounded-lg bg-[#E2E8F0]" />
      <div className="mt-8 space-y-4">
        <div className="h-40 animate-pulse rounded-2xl bg-[#E2E8F0]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#E2E8F0]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#E2E8F0]" />
      </div>
    </div>
  );
}

async function LessonContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = getLessonByRouteId(id);

  if (!lesson) {
    notFound();
  }

  if (id !== formatLessonId(lesson.id)) {
    notFound();
  }

  const stage = getStageForLesson(lesson);
  if (!stage) {
    notFound();
  }

  if (lesson.stageId === 1) {
    return <Phase01CourseView lessonId={lesson.id} />;
  }

  if (isPhase09LessonId(lesson.id)) {
    return <Phase09CourseView lessonId={lesson.id} />;
  }

  if (isPhase08LessonId(lesson.id)) {
    return <Phase08CourseView lessonId={lesson.id} />;
  }

  if (isPhase07LessonId(lesson.id)) {
    return <Phase07CourseView lessonId={lesson.id} />;
  }

  if (isPhase06LessonId(lesson.id)) {
    return <Phase06CourseView lessonId={lesson.id} />;
  }

  if (isPhase05LessonId(lesson.id)) {
    return <Phase05CourseView lessonId={lesson.id} />;
  }

  if (isPhase04LessonId(lesson.id)) {
    return <Phase04CourseView lessonId={lesson.id} />;
  }

  if (isPhase03LessonId(lesson.id)) {
    return <Phase03CourseView lessonId={lesson.id} />;
  }

  if (isPhase02LessonId(lesson.id)) {
    return <Phase02CourseView lessonId={lesson.id} />;
  }

  return <LessonLayout lesson={lesson} stage={stage} />;
}

export default function LessonPage({ params }: LessonPageProps) {
  return (
    <Suspense fallback={<LessonFallback />}>
      <LessonContent params={params} />
    </Suspense>
  );
}
