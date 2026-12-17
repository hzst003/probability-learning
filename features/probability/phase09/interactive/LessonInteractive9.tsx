"use client";

import type { Phase09InteractiveId } from "../types";
import { CorrelationLab } from "./CorrelationLab";
import { CovarianceLab } from "./CovarianceLab";
import { ExpectationLab } from "./ExpectationLab";
import { PlanDecisionLab } from "./PlanDecisionLab";
import { VarianceErrorLab } from "./VarianceErrorLab";

interface LessonInteractive9Props {
  id: Phase09InteractiveId;
}

export function LessonInteractive9({ id }: LessonInteractive9Props) {
  switch (id) {
    case "expectationLab":
      return <ExpectationLab />;
    case "varianceErrorLab":
      return <VarianceErrorLab />;
    case "covarianceLab":
      return <CovarianceLab />;
    case "correlationLab":
      return <CorrelationLab />;
    case "planDecisionLab":
      return <PlanDecisionLab />;
    default:
      return null;
  }
}
