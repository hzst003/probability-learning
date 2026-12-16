import Link from "next/link";
import { stages } from "@/features/probability/data/stages";

export function AppSidebar() {
  return (
    <aside className="hidden w-56 shrink-0 xl:block">
      <div className="sticky top-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-[#0F172A]">学习阶段</h2>
        <ul className="space-y-1">
          {stages.map((stage) => (
            <li key={stage.id}>
              <Link
                href={`#stage-${stage.id}`}
                className="block rounded-lg px-2.5 py-2 text-sm text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#2563EB]"
              >
                <span className="mr-2 font-medium text-[#2563EB]">
                  {String(stage.id).padStart(2, "0")}
                </span>
                {stage.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
