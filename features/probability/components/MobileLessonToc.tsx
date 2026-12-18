"use client";

import { useEffect, useState } from "react";
import { ArrowUp, List, X } from "lucide-react";

interface MobileLessonTocProps {
  items: { id: string; label: string }[];
  /** 大屏已有目录时隐藏本组件的断点类，例如 "xl:hidden" */
  hideClassName?: string;
}

/** 手机端本课目录：右下角浮动按钮 + 底部弹出面板 */
export function MobileLessonToc({ items, hideClassName = "xl:hidden" }: MobileLessonTocProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setShowTop(window.scrollY > 600);
      let current: string | null = null;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 120) current = item.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (items.length === 0) return null;
  const activeIndex = items.findIndex((item) => item.id === active);

  return (
    <div className={hideClassName}>
      <div className="fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2">
        {showTop ? (
          <button
            type="button"
            aria-label="回到顶部"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#475569] shadow-md backdrop-blur"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        ) : null}
        <button
          type="button"
          aria-label="打开本课目录"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#2563EB] px-4 text-sm font-medium text-white shadow-lg"
        >
          <List className="h-4 w-4" />
          {activeIndex >= 0 ? `${activeIndex + 1}/${items.length}` : "目录"}
        </button>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="本课目录">
          <button
            type="button"
            aria-label="关闭目录"
            className="absolute inset-0 bg-[#0F172A]/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-2xl bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#CBD5E1]" />
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F172A]">本课目录</h2>
              <button
                type="button"
                aria-label="关闭目录"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="space-y-1">
              {items.map((item, i) => {
                const current = item.id === active;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={() => setOpen(false)}
                      aria-current={current ? "location" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                        current ? "bg-[#EFF6FF] font-semibold text-[#1D4ED8]" : "text-[#334155] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                          current ? "bg-[#2563EB] text-white" : "bg-[#F1F5F9] text-[#64748B]"
                        }`}
                      >
                        {i + 1}
                      </span>
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      ) : null}
    </div>
  );
}
