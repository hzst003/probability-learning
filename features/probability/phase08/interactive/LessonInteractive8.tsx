"use client";

import type { Phase08InteractiveId } from "../types";
import { LengthLab } from "./LengthLab";
import { LotteryLab } from "./LotteryLab";
import { ProfitSimulator } from "./ProfitSimulator";
import { StabilityLab } from "./StabilityLab";
import { VarianceLab } from "./VarianceLab";

interface LessonInteractive8Props {
  id: Phase08InteractiveId;
}

export function LessonInteractive8({ id }: LessonInteractive8Props) {
  switch (id) {
    case "profitSimulator":
      return <ProfitSimulator />;
    case "lotteryLab":
      return <LotteryLab />;
    case "lengthLab":
      return <LengthLab />;
    case "varianceLab":
      return <VarianceLab />;
    case "stabilityLab":
      return <StabilityLab />;
    default:
      return null;
  }
}
