"use client";

import type { Phase07InteractiveId } from "../types";
import { DistributionCompare } from "./DistributionCompare";
import { DistributionPicker } from "./DistributionPicker";
import { EmpiricalRule } from "./EmpiricalRule";
import { IntervalLab } from "./IntervalLab";
import { NormalLab } from "./NormalLab";
import { QuantileLab } from "./QuantileLab";
import { StandardizeLab } from "./StandardizeLab";

interface LessonInteractive7Props {
  id: Phase07InteractiveId;
}

export function LessonInteractive7({ id }: LessonInteractive7Props) {
  switch (id) {
    case "normalLab":
      return <NormalLab />;
    case "empiricalRule":
      return <EmpiricalRule />;
    case "standardizeLab":
      return <StandardizeLab />;
    case "intervalLab":
      return <IntervalLab />;
    case "quantileLab":
      return <QuantileLab />;
    case "distributionPicker":
      return <DistributionPicker />;
    case "distributionCompare":
      return <DistributionCompare />;
    default:
      return null;
  }
}
