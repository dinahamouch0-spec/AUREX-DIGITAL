"use client";

import { LazyMotion, domAnimation, useReducedMotion, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useRef, type ReactNode } from "react";

/** Drifts its content by `amount` percent of its own height while it crosses the screen. */
export function Parallax({ children, amount = 6, className }: { children: ReactNode; amount?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${-amount}%`, `${amount}%`]);
  return (
    <LazyMotion features={domAnimation} strict>
      <div ref={ref} className={className}>
        <m.div className="h-full" style={{ y: still ? 0 : y }}>{children}</m.div>
      </div>
    </LazyMotion>
  );
}
