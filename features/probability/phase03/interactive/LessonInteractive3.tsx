"use client";

import type { Phase03InteractiveId } from "../types";
import { BayesCalculator } from "./BayesCalculator";
import { ConditionalDemo } from "./ConditionalDemo";
import { DrawTreeDemo } from "./DrawTreeDemo";
import { IndependenceCalculator } from "./IndependenceCalculator";
import { TotalProbDemo } from "./TotalProbDemo";

interface LessonInteractive3Props {
  id: Phase03InteractiveId;
}

export function LessonInteractive3({ id }: LessonInteractive3Props) {
  switch (id) {
    case "conditional":
      return <ConditionalDemo />;
    case "multiplication":
      return <DrawTreeDemo />;
    case "totalProbability":
      return <TotalProbDemo />;
    case "bayes":
      return <BayesCalculator />;
    case "independence":
      return <IndependenceCalculator />;
    default:
      return null;
  }
}
