"use client";

import type { Phase10InteractiveId } from "../types";
import { ConditionalLab } from "./ConditionalLab";
import { FaultJointLab } from "./FaultJointLab";
import { MarginalLab } from "./MarginalLab";
import { RegionSelector } from "./RegionSelector";
import { SalesSimulator } from "./SalesSimulator";

interface LessonInteractive10Props {
  id: Phase10InteractiveId;
}

export function LessonInteractive10({ id }: LessonInteractive10Props) {
  switch (id) {
    case "salesSimulator":
      return <SalesSimulator />;
    case "faultJointLab":
      return <FaultJointLab />;
    case "regionSelector":
      return <RegionSelector />;
    case "marginalLab":
      return <MarginalLab />;
    case "conditionalLab":
      return <ConditionalLab />;
    default:
      return null;
  }
}
