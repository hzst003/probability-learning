"use client";

import type { Phase05InteractiveId } from "../types";
import { BinomialLab } from "./BinomialLab";
import { DistributionArena } from "./DistributionArena";
import { DistributionPicker } from "./DistributionPicker";
import { GeometricLab } from "./GeometricLab";
import { HypergeomLab } from "./HypergeomLab";
import { PoissonLab } from "./PoissonLab";

interface LessonInteractive5Props {
  id: Phase05InteractiveId;
}

export function LessonInteractive5({ id }: LessonInteractive5Props) {
  switch (id) {
    case "binomialLab":
      return <BinomialLab />;
    case "geometricLab":
      return <GeometricLab />;
    case "hypergeomLab":
      return <HypergeomLab />;
    case "poissonLab":
      return <PoissonLab />;
    case "distributionPicker":
      return <DistributionPicker />;
    case "distributionArena":
      return <DistributionArena />;
    default:
      return null;
  }
}
