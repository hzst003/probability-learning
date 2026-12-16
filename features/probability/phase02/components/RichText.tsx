"use client";

import "katex/dist/katex.min.css";
import { Fragment } from "react";
import { InlineMath } from "react-katex";

interface RichTextProps {
  text: string;
  className?: string;
}

/** 渲染含 `$...$` 行内公式的文本 */
export function RichText({ text, className }: RichTextProps) {
  const parts = text.split("$");
  return (
    <span className={className}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <InlineMath key={index} math={part} />
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </span>
  );
}
