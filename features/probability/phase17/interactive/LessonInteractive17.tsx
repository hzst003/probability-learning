"use client";

import type { Phase17InteractiveId } from "../types";
import { LeastSquaresLab } from "./LeastSquaresLab";
import { ModelWorkflowLab } from "./ModelWorkflowLab";
import { MultipleRegressionLab } from "./MultipleRegressionLab";
import { ResidualLab } from "./ResidualLab";
import { SimpleRegressionLab } from "./SimpleRegressionLab";

interface LessonInteractive17Props {
  id: Phase17InteractiveId;
}

export function LessonInteractive17({ id }: LessonInteractive17Props) {
  switch (id) {
    case "simpleRegressionLab":
      return <SimpleRegressionLab />;
    case "leastSquaresLab":
      return <LeastSquaresLab />;
    case "multipleRegressionLab":
      return <MultipleRegressionLab />;
    case "residualLab":
      return <ResidualLab />;
    case "modelWorkflowLab":
      return <ModelWorkflowLab />;
    default:
      return null;
  }
}
