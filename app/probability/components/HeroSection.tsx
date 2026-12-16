"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen } from "lucide-react";

export function HeroSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-10 shadow-sm sm:px-10 sm:py-14"
    >
      <p className="text-sm font-medium tracking-wide text-[#2563EB]">
        Light Mathematics Lab
      </p>
      <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
        从真实问题出发
        <br />
        理解概率世界
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-[#64748B] sm:text-lg">
        100 节系统课程，从随机事件到高级概率模型。
        <br />
        通过真实场景、数学推导和可视化实验，逐步理解概率论。
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/probability/lesson/01"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
        >
          开始学习
          <ArrowRight className="h-4 w-4" />
        </Link>
        <a
          href="#courses"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-medium text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          <BookOpen className="h-4 w-4" />
          浏览全部课程
        </a>
      </div>
    </motion.section>
  );
}
