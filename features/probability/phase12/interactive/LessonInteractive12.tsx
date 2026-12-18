"use client";

import type { Phase12InteractiveId } from "../types";
import { ChebyshevLab } from "./ChebyshevLab";
import { CoinTossLab } from "./CoinTossLab";
import { ConvergenceLab } from "./ConvergenceLab";
import { IIDSamplingLab } from "./IIDSamplingLab";
import { SampleMeanLab } from "./SampleMeanLab";

interface LessonInteractive12Props {
  id: Phase12InteractiveId;
}

export function LessonInteractive12({ id }: LessonInteractive12Props) {
  switch (id) {
    case "coinTossLab":
      return <CoinTossLab />;
    case "convergenceLab":
      return <ConvergenceLab />;
    case "chebyshevLab":
      return <ChebyshevLab />;
    case "iidSamplingLab":
      return <IIDSamplingLab />;
    case "sampleMeanLab":
      return <SampleMeanLab />;
    default:
      return null;
  }
}
