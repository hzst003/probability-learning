"use client";

import type { Phase19InteractiveId } from "../types";
import { BayesianInferenceLab } from "./BayesianInferenceLab";
import { FailurePredictionLab } from "./FailurePredictionLab";
import { InformationEntropyLab } from "./InformationEntropyLab";
import { ProductionDataLab } from "./ProductionDataLab";
import { ProductionRiskSimulator } from "./ProductionRiskSimulator";

interface LessonInteractive19Props {
  id: Phase19InteractiveId;
}

export function LessonInteractive19({ id }: LessonInteractive19Props) {
  switch (id) {
    case "bayesianInferenceLab":
      return <BayesianInferenceLab />;
    case "informationEntropyLab":
      return <InformationEntropyLab />;
    case "productionRiskSimulator":
      return <ProductionRiskSimulator />;
    case "failurePredictionLab":
      return <FailurePredictionLab />;
    case "productionDataLab":
      return <ProductionDataLab />;
    default:
      return null;
  }
}
