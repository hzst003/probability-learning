"use client";

import type { Phase11InteractiveId } from "../types";
import { CovarianceLab2d } from "./CovarianceLab2d";
import { DoubleIntegralLab } from "./DoubleIntegralLab";
import { IndependenceLab } from "./IndependenceLab";
import { JointDensityLab } from "./JointDensityLab";
import { ScatterMeasureLab } from "./ScatterMeasureLab";

interface LessonInteractive11Props {
  id: Phase11InteractiveId;
}

export function LessonInteractive11({ id }: LessonInteractive11Props) {
  switch (id) {
    case "scatterMeasureLab":
      return <ScatterMeasureLab />;
    case "jointDensityLab":
      return <JointDensityLab />;
    case "doubleIntegralLab":
      return <DoubleIntegralLab />;
    case "independenceLab":
      return <IndependenceLab />;
    case "covarianceLab2d":
      return <CovarianceLab2d />;
    default:
      return null;
  }
}
