"use client";

import type { ReactNode } from "react";
import type { Phase03Figure } from "../types";
import { RichText } from "../../phase02/components/RichText";
import {
  LESSON18_LINES,
  type BayesInput,
} from "../utils/probability";
import { BayesFrequencyChart } from "./BayesFrequencyChart";
import { ConditionalVenn } from "./ConditionalVenn";
import { DrawTree } from "./DrawTree";
import { IndependenceMosaic } from "./IndependenceMosaic";
import { LineBarChart } from "./LineBarChart";
import { ProductionLineTree } from "./ProductionLineTree";
import { SharedPowerFigure } from "./SharedPowerFigure";

const LESSON19_INPUT: BayesInput = { prior: 0.02, sensitivity: 0.95, falsePositive: 0.05 };

function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      {title ? <p className="text-sm font-semibold text-[#0F172A]">{title}</p> : null}
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">{children}</div>
    </div>
  );
}

function FigureBody({ id }: { id: Phase03Figure["id"] }) {
  switch (id) {
    case "conditional-venn":
      return (
        <div className="space-y-4">
          <Panel title="没有已知条件：样本空间是全部 1000 个产品">
            <ConditionalVenn given="none" />
          </Panel>
          <Panel title="已知产品出现故障：样本空间缩小为圆 B">
            <ConditionalVenn given="B" />
          </Panel>
        </div>
      );
    case "draw-trees":
      return (
        <div className="space-y-4">
          <Panel>
            <DrawTree total={100} defective={10} replace={false} />
          </Panel>
          <Panel>
            <DrawTree total={100} defective={10} replace />
          </Panel>
        </div>
      );
    case "line-tree-bars":
      return (
        <div className="space-y-4">
          <Panel>
            <ProductionLineTree lines={LESSON18_LINES} />
          </Panel>
          <Panel>
            <LineBarChart lines={LESSON18_LINES} />
          </Panel>
        </div>
      );
    case "bayes-frequency":
      return (
        <Panel>
          <BayesFrequencyChart total={10000} input={LESSON19_INPUT} />
        </Panel>
      );
    case "independence-mosaic":
      return (
        <div className="grid gap-3 md:grid-cols-3">
          <Panel>
            <IndependenceMosaic title="① 独立" pA={0.4} pB={0.5} pAB={0.2} />
          </Panel>
          <Panel>
            <IndependenceMosaic title="② 互斥" pA={0.4} pB={0.5} pAB={0} />
          </Panel>
          <Panel>
            <IndependenceMosaic title="③ 正相关（不独立）" pA={0.4} pB={0.5} pAB={0.35} />
          </Panel>
        </div>
      );
    case "shared-power":
      return (
        <Panel>
          <SharedPowerFigure />
        </Panel>
      );
    default:
      return null;
  }
}

interface LessonFigureProps {
  figure: Phase03Figure;
  index: number;
}

export function LessonFigure({ figure, index }: LessonFigureProps) {
  return (
    <figure className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
      <figcaption className="text-base font-semibold text-[#0F172A]">
        图 {index}：{figure.title}
      </figcaption>
      <FigureBody id={figure.id} />
      <p className="text-sm leading-7 text-[#475569]">
        <RichText text={figure.caption} />
      </p>
    </figure>
  );
}
