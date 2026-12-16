"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

/**
 * Plotly 动态封装：禁止在服务端直接访问 window。
 * 后续课程实验可复用此组件传入 data / layout。
 */
const Plot = dynamic(() => import("react-plotly.js"), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#64748B]">
      图表加载中…
    </div>
  ),
});

type PlotProps = ComponentProps<typeof Plot>;

export function PlotlyChart(props: PlotProps) {
  return <Plot {...props} style={{ width: "100%", height: "100%" }} useResizeHandler />;
}
