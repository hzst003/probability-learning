"use client";

import type { Phase15InteractiveId } from "../types";
import { ConfidenceIntervalLab } from "./ConfidenceIntervalLab";
import { HypothesisTestingLab } from "./HypothesisTestingLab";
import { IntervalEstimationLab } from "./IntervalEstimationLab";
import { PointEstimationLab } from "./PointEstimationLab";
import { PValueLab } from "./PValueLab";

interface LessonInteractive15Props {
  id: Phase15InteractiveId;
}

export function LessonInteractive15({ id }: LessonInteractive15Props) {
  switch (id) {
    case "pointEstimationLab":
      return <PointEstimationLab />;
    case "intervalEstimationLab":
      return <IntervalEstimationLab />;
    case "confidenceIntervalLab":
      return <ConfidenceIntervalLab />;
    case "hypothesisTestingLab":
      return <HypothesisTestingLab />;
    case "pValueLab":
      return <PValueLab />;
    default:
      return null;
  }
}
