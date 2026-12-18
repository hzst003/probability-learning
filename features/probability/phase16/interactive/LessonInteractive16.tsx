"use client";

import type { Phase16InteractiveId } from "../types";
import { AnovaLab } from "./AnovaLab";
import { ChiSquareLab } from "./ChiSquareLab";
import { CorrelationLab } from "./CorrelationLab";
import { OneSampleTestLab } from "./OneSampleTestLab";
import { TwoSampleTestLab } from "./TwoSampleTestLab";

interface LessonInteractive16Props {
  id: Phase16InteractiveId;
}

export function LessonInteractive16({ id }: LessonInteractive16Props) {
  switch (id) {
    case "oneSampleTestLab":
      return <OneSampleTestLab />;
    case "twoSampleTestLab":
      return <TwoSampleTestLab />;
    case "anovaLab":
      return <AnovaLab />;
    case "chiSquareLab":
      return <ChiSquareLab />;
    case "correlationLab":
      return <CorrelationLab />;
    default:
      return null;
  }
}
