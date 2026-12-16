import type { Phase01VisualId } from "../types";
import { ClassicalDiceLottery } from "./ClassicalDiceLottery";
import { ComplementDiagram } from "./ComplementDiagram";
import { EventSetDiagram } from "./EventSetDiagram";
import { FrequencyTrendChart } from "./FrequencyTrendChart";
import { GeometricRegions } from "./GeometricRegions";
import { InclusionMutexDiagram } from "./InclusionMutexDiagram";
import { ProbabilityAxis } from "./ProbabilityAxis";
import { RandomVsDeterministic } from "./RandomVsDeterministic";
import { SampleSpaceTree } from "./SampleSpaceTree";
import { VennUnionIntersect } from "./VennUnionIntersect";

interface LessonVisualProps {
  visualId: Phase01VisualId;
}

export function LessonVisual({ visualId }: LessonVisualProps) {
  switch (visualId) {
    case "randomVsDeterministic":
      return <RandomVsDeterministic />;
    case "sampleSpaceTree":
      return <SampleSpaceTree />;
    case "eventSetDiagram":
      return <EventSetDiagram />;
    case "vennUnionIntersect":
      return <VennUnionIntersect />;
    case "complementDiagram":
      return <ComplementDiagram />;
    case "inclusionMutex":
      return <InclusionMutexDiagram />;
    case "classicalDiceLottery":
      return <ClassicalDiceLottery />;
    case "geometricRegions":
      return <GeometricRegions />;
    case "probabilityAxis":
      return <ProbabilityAxis />;
    case "frequencyTrend":
      return <FrequencyTrendChart />;
    default: {
      const _exhaustive: never = visualId;
      return _exhaustive;
    }
  }
}
