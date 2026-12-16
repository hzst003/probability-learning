import { getCourseStatistics } from "@/features/probability/utils/courseHelpers";

export function StatisticsOverview() {
  const stats = getCourseStatistics();

  const items = [
    { label: "总课程数", value: stats.totalLessons },
    { label: "学习阶段", value: stats.totalStages },
    { label: "单课教学环节", value: stats.lessonSections },
  ];

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-6 shadow-sm"
        >
          <div className="text-3xl font-semibold tracking-tight text-[#0F172A]">
            {item.value}
          </div>
          <div className="mt-2 text-sm text-[#64748B]">{item.label}</div>
        </div>
      ))}
    </section>
  );
}
