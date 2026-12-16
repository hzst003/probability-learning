interface ProgressIndicatorProps {
  current: number;
  total?: number;
}

export function ProgressIndicator({
  current,
  total = 10,
}: ProgressIndicatorProps) {
  const percent = Math.round((current / total) * 100);

  return (
    <div className="w-full max-w-xs">
      <div className="mb-1 flex items-center justify-between text-xs text-[#64748B]">
        <span>
          第一阶段进度：第 {current} / {total} 课
        </span>
        <span>{percent}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
        <div
          className="h-full rounded-full bg-[#2563EB] transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
