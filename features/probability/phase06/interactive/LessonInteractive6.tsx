"use client";

import type { Phase06InteractiveId } from "../types";
import { AreaCalculator } from "./AreaCalculator";
import { BusLab } from "./BusLab";
import { DensityLab } from "./DensityLab";
import { ExponentialLab } from "./ExponentialLab";
import { WeightLab } from "./WeightLab";

interface LessonInteractive6Props {
  id: Phase06InteractiveId;
}

export function LessonInteractive6({ id }: LessonInteractive6Props) {
  switch (id) {
    case "weightLab":
      return <WeightLab />;
    case "densityLab":
      return <DensityLab />;
    case "areaCalculator":
      return <AreaCalculator />;
    case "busLab":
      return <BusLab />;
    case "exponentialLab":
      return <ExponentialLab />;
    default:
      return null;
  }
}
