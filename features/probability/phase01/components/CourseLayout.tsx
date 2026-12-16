import type { ReactNode } from "react";
import type { Phase01TocItem } from "../types";
import { CourseSidebar } from "./CourseSidebar";
import { KnowledgeToc } from "./KnowledgeToc";
import { LessonNavigation } from "./LessonNavigation";
import { PhaseHeader } from "./PhaseHeader";

interface CourseLayoutProps {
  lessonId: number;
  title: string;
  toc: Phase01TocItem[];
  children: ReactNode;
}

export function CourseLayout({
  lessonId,
  title,
  toc,
  children,
}: CourseLayoutProps) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <CourseSidebar currentId={lessonId} />
        <div className="min-w-0 flex-1">
          <PhaseHeader lessonId={lessonId} title={title} />
          <div className="mt-6 space-y-5">{children}</div>
          <LessonNavigation lessonId={lessonId} />
        </div>
        <KnowledgeToc items={toc} />
      </div>
    </div>
  );
}
