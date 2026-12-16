"use client";

import { create } from "zustand";

interface LessonStoreState {
  searchQuery: string;
  selectedStageId: number | null;
  selectedLessonId: number | null;
  setSearchQuery: (query: string) => void;
  setSelectedStageId: (stageId: number | null) => void;
  setSelectedLessonId: (lessonId: number | null) => void;
  clearFilters: () => void;
}

export const useLessonStore = create<LessonStoreState>((set) => ({
  searchQuery: "",
  selectedStageId: null,
  selectedLessonId: null,
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedStageId: (stageId) => set({ selectedStageId: stageId }),
  setSelectedLessonId: (lessonId) => set({ selectedLessonId: lessonId }),
  clearFilters: () =>
    set({
      searchQuery: "",
      selectedStageId: null,
    }),
}));
