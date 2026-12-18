import { CourseLayout2 } from "../phase02/components/CourseLayout2";
import { LessonBody18 } from "../phase18/components/LessonBody18";
import { StageSidebar18 } from "../phase18/components/StageSidebar18";
import { CourseCompletion } from "./components/CourseCompletion";
import { RelationNav19 } from "./components/RelationNav19";
import { getPhase19Lesson } from "./data";
import { LessonInteractive19 } from "./interactive/LessonInteractive19";
import { PHASE19_LESSON_IDS, PHASE19_STAGE_TITLE, PHASE19_TOC } from "./types";
import { Phase19Figure } from "./visuals/Phase19Figure";

interface CourseView19Props {
  lessonId: number;
}

const LAST_LESSON = PHASE19_LESSON_IDS[PHASE19_LESSON_IDS.length - 1];

/** 第 96—100 课（贝叶斯推断、信息熵、综合项目）统一页面：13 个教学步骤 */
export function CourseView19({ lessonId }: CourseView19Props) {
  const content = getPhase19Lesson(lessonId);

  if (!content) {
    return null;
  }

  return (
    <CourseLayout2
      lessonId={content.id}
      title={content.title}
      english={content.english}
      question={content.question}
      stageTitle={PHASE19_STAGE_TITLE}
      stageLessonIds={[...PHASE19_LESSON_IDS]}
      toc={PHASE19_TOC}
      sidebar={<StageSidebar18 lessonId={content.id} lessonIds={PHASE19_LESSON_IDS} toc={PHASE19_TOC} heading="贝叶斯推断、信息熵与综合实践（96—100 课）" />}
    >
      <LessonBody18
        content={content}
        figures={content.figures.map((figure, index) => (
          <Phase19Figure key={figure.id} figure={figure} index={index + 1} />
        ))}
        interactive={<LessonInteractive19 id={content.interactive.id} />}
        afterSummary={content.id === LAST_LESSON ? <CourseCompletion /> : null}
      />
      <RelationNav19 lessonId={content.id} />
    </CourseLayout2>
  );
}
