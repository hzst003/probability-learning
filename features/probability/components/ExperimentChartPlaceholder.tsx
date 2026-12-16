"use client";

/**
 * 实验画布占位组件。
 * 后续课程可在此接入：
 * - react-plotly.js（动态导入）
 * - d3
 * - mathjs
 */
export default function ExperimentChartPlaceholder() {
  return (
    <div className="experiment-slot">
      <p className="text-base font-medium text-[#0F172A]">实验区域占位</p>
      <p className="max-w-md text-sm leading-6 text-[#64748B]">
        该课程的互动实验将在后续课程开发阶段完成。已预留 Plotly / D3 / Math.js
        接入位置。
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2 text-xs text-[#64748B]">
        <span className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1">
          Plotly.js
        </span>
        <span className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1">
          D3.js
        </span>
        <span className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1">
          Math.js
        </span>
      </div>
    </div>
  );
}
