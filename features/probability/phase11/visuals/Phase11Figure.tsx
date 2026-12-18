"use client";

import { useMemo } from "react";
import { RichText } from "../../phase02/components/RichText";
import { DensityHeatmap } from "../charts/DensityHeatmap";
import { DensitySurface } from "../charts/DensitySurface";
import { JointScatter } from "../charts/JointScatter";
import { MeanLinesOverlay } from "../charts/MeanLinesOverlay";
import type { Phase11Figure as Phase11FigureData, Phase11FigureId } from "../types";
import {
  DEFAULT_PASS_RECT,
  DEFAULT_PRODUCT_PARAMS,
  EXAMPLE_PRODUCTS,
  sampleBivariateNormalSeeded,
} from "../utils/bivariate";
import { generateEquipmentYield, generateLengthWidthPairs, computeSample2DStats } from "../utils/stats2d";

interface Phase11FigureProps {
  figure: Phase11FigureData;
  index: number;
}

function ProductScatter() {
  return (
    <JointScatter
      points={EXAMPLE_PRODUCTS}
      xDomain={[99.5, 100.8]}
      yDomain={[49.7, 50.5]}
      ariaLabel="四件产品的长度宽度散点"
    />
  );
}

function OneDToTwoD() {
  const full = EXAMPLE_PRODUCTS;
  const flat = full.map((p) => ({ x: p.x, y: 50 }));
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <p className="mb-1 text-xs font-medium text-[#64748B]">只看长度（压到 Y=50）</p>
        <JointScatter points={flat} xDomain={[99.5, 100.8]} yDomain={[49.5, 50.5]} height={240} ariaLabel="一维长度" />
      </div>
      <div>
        <p className="mb-1 text-xs font-medium text-[#64748B]">同时看长度与宽度</p>
        <JointScatter points={full} xDomain={[99.5, 100.8]} yDomain={[49.5, 50.5]} height={240} ariaLabel="二维展开" />
      </div>
    </div>
  );
}

function DensityHeat() {
  return <DensityHeatmap params={DEFAULT_PRODUCT_PARAMS} showPassRegion passRect={DEFAULT_PASS_RECT} />;
}

function DensitySurf() {
  return <DensitySurface params={DEFAULT_PRODUCT_PARAMS} height={360} />;
}

function PassRegion() {
  const cloud = useMemo(() => sampleBivariateNormalSeeded(200, DEFAULT_PRODUCT_PARAMS, 58001), []);
  return (
    <JointScatter
      points={cloud}
      passRect={DEFAULT_PASS_RECT}
      xDomain={[98.8, 101.2]}
      yDomain={[49.0, 51.0]}
      ariaLabel="合格矩形与样本"
    />
  );
}

function IntegralVolume() {
  return (
    <div className="space-y-2">
      <DensityHeatmap params={DEFAULT_PRODUCT_PARAMS} showPassRegion />
      <p className="text-sm text-[#475569]">绿色矩形下方的“密度体积”就是合格概率 P((X,Y)∈D)。</p>
    </div>
  );
}

function IndepScatter() {
  const pts = useMemo(() => generateEquipmentYield("independent", 100, 59011), []);
  const stats = computeSample2DStats(pts);
  return (
    <JointScatter
      points={pts}
      xLabel="设备 A"
      yLabel="设备 B"
      xUnit="件"
      yUnit="件"
      showMeans
      meanX={stats.meanX}
      meanY={stats.meanY}
      ariaLabel="独立产量散点"
    />
  );
}

function SharedScatter() {
  const pts = useMemo(() => generateEquipmentYield("sharedFactor", 100, 59022, 0.8), []);
  const stats = computeSample2DStats(pts);
  return (
    <JointScatter
      points={pts}
      xLabel="设备 A"
      yLabel="设备 B"
      xUnit="件"
      yUnit="件"
      showMeans
      meanX={stats.meanX}
      meanY={stats.meanY}
      color="#16A34A"
      ariaLabel="共因相关产量散点"
    />
  );
}

function MeanLines() {
  const pts = useMemo(() => generateLengthWidthPairs(60, 0.7, 60033), []);
  const stats = computeSample2DStats(pts);
  return <MeanLinesOverlay points={pts} meanX={stats.meanX} meanY={stats.meanY} />;
}

function CorrCompare() {
  const pos = useMemo(() => generateLengthWidthPairs(50, 0.85, 60041), []);
  const neg = useMemo(() => generateLengthWidthPairs(50, -0.85, 60042), []);
  const zero = useMemo(() => generateLengthWidthPairs(50, 0, 60043), []);
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <div>
        <p className="mb-1 text-xs font-medium text-[#166534]">正相关</p>
        <JointScatter points={pos} height={220} color="#16A34A" ariaLabel="正相关" />
      </div>
      <div>
        <p className="mb-1 text-xs font-medium text-[#991B1B]">负相关</p>
        <JointScatter points={neg} height={220} color="#DC2626" ariaLabel="负相关" />
      </div>
      <div>
        <p className="mb-1 text-xs font-medium text-[#1D4ED8]">接近零相关</p>
        <JointScatter points={zero} height={220} ariaLabel="零相关" />
      </div>
    </div>
  );
}

function renderFigure(id: Phase11FigureId) {
  switch (id) {
    case "product-scatter":
      return <ProductScatter />;
    case "1d-to-2d":
      return <OneDToTwoD />;
    case "density-heatmap":
      return <DensityHeat />;
    case "density-surface":
      return <DensitySurf />;
    case "pass-region":
      return <PassRegion />;
    case "integral-volume":
      return <IntegralVolume />;
    case "indep-scatter":
      return <IndepScatter />;
    case "shared-scatter":
      return <SharedScatter />;
    case "mean-lines":
      return <MeanLines />;
    case "corr-compare":
      return <CorrCompare />;
    default:
      return null;
  }
}

export function Phase11Figure({ figure, index }: Phase11FigureProps) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          图 {index}：{figure.title}
        </p>
      </div>
      <div className="p-3 sm:p-4">{renderFigure(figure.id)}</div>
      <figcaption className="border-t border-[#E2E8F0] px-4 py-3 text-sm leading-7 text-[#475569]">
        <RichText text={figure.caption} />
      </figcaption>
    </figure>
  );
}
