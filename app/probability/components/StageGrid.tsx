import { stages } from "@/features/probability/data/stages";
import { StageCard } from "./StageCard";

export function StageGrid() {
  return (
    <section id="stages" className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          十大学习阶段
        </h2>
        <p className="mt-2 text-sm text-[#64748B]">
          从基础随机事件到高级综合应用，形成完整学习路径。
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stages.map((stage) => (
          <StageCard key={stage.id} stage={stage} />
        ))}
      </div>
    </section>
  );
}
