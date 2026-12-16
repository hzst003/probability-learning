import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "概率论互动学习实验室 | Probability Lab",
    template: "%s | Probability Lab",
  },
  description:
    "从真实问题出发，通过数学原理、公式推导和互动实验学习概率论。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
