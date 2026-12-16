"use client";

import type { Phase04InteractiveId } from "../types";
import { CdfExplorer } from "./CdfExplorer";
import { DistributionLab } from "./DistributionLab";
import { FaultSimulator } from "./FaultSimulator";
import { QualitySimulator } from "./QualitySimulator";
import { SalesSimulator } from "./SalesSimulator";

interface LessonInteractive4Props {
  id: Phase04InteractiveId;
}

export function LessonInteractive4({ id }: LessonInteractive4Props) {
  switch (id) {
    case "salesSimulator":
      return <SalesSimulator />;
    case "faultSimulator":
      return <FaultSimulator />;
    case "distributionLab":
      return <DistributionLab />;
    case "cdfExplorer":
      return <CdfExplorer />;
    case "qualitySimulator":
      return <QualitySimulator />;
    default:
      return null;
  }
}
