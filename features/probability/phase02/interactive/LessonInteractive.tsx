"use client";

import type { Phase02InteractiveId } from "../types";
import { AdditionDemo } from "./AdditionDemo";
import { CombinationDemo } from "./CombinationDemo";
import { MultiplicationDemo } from "./MultiplicationDemo";
import { PermutationDemo } from "./PermutationDemo";
import { RepeatDemo } from "./RepeatDemo";

interface LessonInteractiveProps {
  id: Phase02InteractiveId;
}

export function LessonInteractive({ id }: LessonInteractiveProps) {
  switch (id) {
    case "addition":
      return <AdditionDemo />;
    case "multiplication":
      return <MultiplicationDemo />;
    case "permutation":
      return <PermutationDemo />;
    case "combination":
      return <CombinationDemo />;
    case "repeat":
      return <RepeatDemo />;
    default:
      return null;
  }
}
