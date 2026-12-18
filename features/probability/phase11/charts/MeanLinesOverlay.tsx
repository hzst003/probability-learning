"use client";

import { JointScatter } from "./JointScatter";
import type { Point2D } from "../utils/bivariate";

export interface MeanLinesOverlayProps {
  points: readonly Point2D[];
  meanX: number;
  meanY: number;
  xLabel?: string;
  yLabel?: string;
  xUnit?: string;
  yUnit?: string;
  height?: number;
  ariaLabel?: string;
}

/** 带均值十字线的散点图（第 60 课静态图/Lab 复用） */
export function MeanLinesOverlay({
  points,
  meanX,
  meanY,
  xLabel = "长度 X",
  yLabel = "宽度 Y",
  xUnit = "mm",
  yUnit = "mm",
  height = 320,
  ariaLabel = "带均值线的二维散点图",
}: MeanLinesOverlayProps) {
  return (
    <JointScatter
      points={points}
      meanX={meanX}
      meanY={meanY}
      showMeans
      xLabel={xLabel}
      yLabel={yLabel}
      xUnit={xUnit}
      yUnit={yUnit}
      height={height}
      ariaLabel={ariaLabel}
    />
  );
}
