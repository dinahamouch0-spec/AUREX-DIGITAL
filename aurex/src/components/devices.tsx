"use client";

import Image, { type StaticImageData } from "next/image";
import { LazyMotion, domAnimation, useReducedMotion, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useRef } from "react";

type P = { shot: StaticImageData; alt: string; sizes: string; className?: string };

/** A long capture of the live concept, scrolling inside its frame as you scroll past it. */
function Screen({ shot, alt, sizes, ratio }: P & { ratio: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 10%"] });
  const spare = Math.max(0, 1 - (shot.width / shot.height) / ratio);
  const y = useTransform(scrollYProgress, [0, 1], ["0%", `${-spare * 100}%`]);
  return (
    <LazyMotion features={domAnimation} strict>
      <div ref={ref} className="relative overflow-hidden bg-ink" style={{ aspectRatio: ratio }}>
        <m.div style={{ y: still ? 0 : y }}><Image src={shot} alt={alt} sizes={sizes} className="h-auto w-full" /></m.div>
      </div>
    </LazyMotion>
  );
}

export const Laptop = (p: P) => (
  <div className={`device ${p.className ?? ""}`}>
    <div className="mx-[5.5%] rounded-t-[10px] border border-paper/25 border-b-0 bg-[#0b0b0b] p-[1.4%] pb-[1.8%] shadow-[0_40px_80px_-20px_rgb(0_0_0/.7)]">
      <Screen {...p} ratio={16 / 10} />
    </div>
    <div className="relative h-[clamp(6px,0.8vw,13px)] rounded-b-[14px] bg-gradient-to-b from-[#8b8b8b] via-[#3a3a3a] to-[#141414]">
      <span className="absolute left-1/2 top-0 h-[45%] w-[13%] -translate-x-1/2 rounded-b-[6px] bg-[#1c1c1c]" />
    </div>
  </div>
);

export const Phone = (p: P) => (
  <div className={`device ${p.className ?? ""}`}>
    <div className="rounded-[clamp(22px,2.6vw,40px)] border border-paper/30 bg-[#0b0b0b] p-[3.2%] shadow-[0_40px_80px_-20px_rgb(0_0_0/.75)]">
      <div className="overflow-hidden rounded-[clamp(18px,2.2vw,34px)]"><Screen {...p} ratio={390 / 844} /></div>
    </div>
  </div>
);
