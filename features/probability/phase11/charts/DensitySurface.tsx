"use client";

import { useMemo } from "react";
import { PlotlyChart } from "@/features/probability/components/PlotlyChart";
import type { BivariateNormalParams } from "../utils/bivariate";
import { densityGrid, sanitizeParams } from "../utils/bivariate";

export interface DensitySurfaceProps {
  params: Partial<BivariateNormalParams>;
  height?: number;
  nx?: number;
  ny?: number;
}

/** Plotly 三维联合密度曲面 */
export function DensitySurface({ params, height = 380, nx = 28, ny = 28 }: DensitySurfaceProps) {
  const p = sanitizeParams(params);
  const grid = useMemo(() => densityGrid(p, { nx, ny, kSigma: 3 }), [p.muX, p.muY, p.sigmaX, p.sigmaY, p.rho, nx, ny]);

  const data = useMemo(
    () => [
      {
        type: "surface" as const,
        x: grid.xs,
        y: grid.ys,
        z: grid.z,
        colorscale: [
          [0, "#EFF6FF"],
          [0.4, "#93C5FD"],
          [0.75, "#2563EB"],
          [1, "#1E3A8A"],
        ],
        showscale: true,
        colorbar: { title: "f(x,y)", titleside: "right" },
        hovertemplate: "X=%{x:.2f} mm<br>Y=%{y:.2f} mm<br>f=%{z:.4f}<extra></extra>",
      },
    ],
    [grid],
  );

  const layout = useMemo(
    () => ({
      autosize: true,
      height,
      margin: { l: 40, r: 20, t: 30, b: 20 },
      paper_bgcolor: "#FFFFFF",
      scene: {
        xaxis: { title: "长度 X（mm）", backgroundcolor: "#F8FAFC", gridcolor: "#E2E8F0" },
        yaxis: { title: "宽度 Y（mm）", backgroundcolor: "#F8FAFC", gridcolor: "#E2E8F0" },
        zaxis: { title: "密度 f(x,y)", backgroundcolor: "#F8FAFC", gridcolor: "#E2E8F0" },
        camera: { eye: { x: 1.6, y: 1.6, z: 1.1 } },
      },
      title: { text: "联合概率密度曲面", font: { size: 14, color: "#0F172A" } },
    }),
    [height],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white" style={{ height }}>
      <PlotlyChart data={data} layout={layout} config={{ displayModeBar: false, responsive: true }} />
    </div>
  );
}
