"use client";

import type { Phase13InteractiveId } from "../types";
import { BinomialNormalLab } from "./BinomialNormalLab";
import { CentralLimitLab } from "./CentralLimitLab";
import { MonteCarloLab } from "./MonteCarloLab";
import { ProbabilityConvergenceLab } from "./ProbabilityConvergenceLab";
import { SampleSizeLab } from "./SampleSizeLab";

interface LessonInteractive13Props {
  id: Phase13InteractiveId;
}

export function LessonInteractive13({ id }: LessonInteractive13Props) {
  switch (id) {
    case "centralLimitLab":
      return <CentralLimitLab />;
    case "sampleSizeLab":
      return <SampleSizeLab />;
    case "binomialNormalLab":
      return <BinomialNormalLab />;
    case "monteCarloLab":
      return <MonteCarloLab />;
    case "probabilityConvergenceLab":
      return <ProbabilityConvergenceLab />;
    default:
      return null;
  }
}
