"use client";

import type { Phase18InteractiveId } from "../types";
import { MachineStateLab } from "./MachineStateLab";
import { MarkovChainLab } from "./MarkovChainLab";
import { PoissonProcessLab } from "./PoissonProcessLab";
import { QueueingTheoryLab } from "./QueueingTheoryLab";
import { SurvivalAnalysisLab } from "./SurvivalAnalysisLab";

interface LessonInteractive18Props {
  id: Phase18InteractiveId;
}

export function LessonInteractive18({ id }: LessonInteractive18Props) {
  switch (id) {
    case "machineStateLab":
      return <MachineStateLab />;
    case "markovChainLab":
      return <MarkovChainLab />;
    case "poissonProcessLab":
      return <PoissonProcessLab />;
    case "queueingTheoryLab":
      return <QueueingTheoryLab />;
    case "survivalAnalysisLab":
      return <SurvivalAnalysisLab />;
    default:
      return null;
  }
}
