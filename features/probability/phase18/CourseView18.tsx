import { CourseLayout2 } from "../phase02/components/CourseLayout2";
import { LessonBody18 } from "./components/LessonBody18";
import { RelationNav18 } from "./components/RelationNav18";
import { StageSidebar18 } from "./components/StageSidebar18";
import { getPhase18Lesson } from "./data";
import { LessonInteractive18 } from "./interactive/LessonInteractive18";
import { PHASE18_LESSON_IDS, PHASE18_STAGE_TITLE, PHASE18_TOC } from "./types";
import { Phase18Figure } from "./visuals/Phase18Figure";

interface CourseView18Props {
  lessonId: number;
}

/** 第 91—95 课（随机过程、马尔可夫链、泊松过程、排队论、生存分析）统一页面：13 个教学步骤 */
export function CourseView18({ lessonId }: CourseView18Props) {
  const content = getPhase18Lesson(lessonId);

  if (!content) {
    return null;
  }

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE18_STAGE_TITLE}
      stageLessonIds={[...PHASE18_LESSON_IDS]}
      toc={PHASE18_TOC}
      sidebar={<StageSidebar18 lessonId={content.id} />}
    >
      <LessonBody18
        content={content}
        figures={content.figures.map((figure, index) => (
          <Phase18Figure key={figure.id} figure={figure} index={index + 1} />
        ))}
        interactive={<LessonInteractive18 id={content.interactive.id} />}
      />
      <RelationNav18 lessonId={content.id} />
    </CourseLayout2>
  );
}
