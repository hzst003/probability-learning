import type { ReactNode } from "react";
import { MobileLessonToc } from "@/features/probability/components/MobileLessonToc";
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
    <div className="mx-auto max-w-[1440px] px-3 pt-4 pb-20 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <CourseSidebar currentId={lessonId} />
        <div className="min-w-0 flex-1">
          <PhaseHeader lessonId={lessonId} title={title} />
          <div className="mt-4 space-y-3 sm:mt-6 sm:space-y-5">{children}</div>
          <LessonNavigation lessonId={lessonId} />
        </div>
        <KnowledgeToc items={toc} />
      </div>
      <MobileLessonToc items={toc} />
    </div>
  );
}
