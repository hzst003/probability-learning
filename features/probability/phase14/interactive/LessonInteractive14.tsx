"use client";

import type { Phase14InteractiveId } from "../types";
import { ParameterEstimationLab } from "./ParameterEstimationLab";
import { PopulationSampleLab } from "./PopulationSampleLab";
import { SampleStatisticsLab } from "./SampleStatisticsLab";
import { SamplingDistributionLab } from "./SamplingDistributionLab";
import { SamplingMethodsLab } from "./SamplingMethodsLab";

interface LessonInteractive14Props {
  id: Phase14InteractiveId;
}

export function LessonInteractive14({ id }: LessonInteractive14Props) {
  switch (id) {
    case "populationSampleLab":
      return <PopulationSampleLab />;
    case "samplingMethodsLab":
      return <SamplingMethodsLab />;
    case "sampleStatisticsLab":
      return <SampleStatisticsLab />;
    case "samplingDistributionLab":
      return <SamplingDistributionLab />;
    case "parameterEstimationLab":
      return <ParameterEstimationLab />;
    default:
      return null;
  }
}
