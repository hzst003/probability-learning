import type { Metadata } from "next";
import { AppFooter } from "./components/AppFooter";
import { AppHeader } from "./components/AppHeader";
import "@/features/probability/styles/lesson.css";

export const metadata: Metadata = {
  description:
    "从真实问题出发，通过数学原理、公式推导和互动实验学习概率论。",
};

export default function ProbabilityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="probability-app flex min-h-full flex-col bg-[#F8FAFC] text-[#0F172A]">
      <AppHeader />
      <main className="flex-1">{children}</main>
      <AppFooter />
    </div>
  );
}
