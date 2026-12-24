"use client";

import Image from "next/image";
import { useState } from "react";
import front from "@/assets/corvane-front.jpg";
import rear from "@/assets/corvane-rear.jpg";
import side from "@/assets/corvane-side.jpg";

const views = [
  { id: "Front", src: front, alt: "Front three-quarter view of the car in a dark showroom." },
  { id: "Profile", src: side, alt: "Side profile of the car, drawn by reflected light." },
  { id: "Rear", src: rear, alt: "Rear three-quarter view with a red light line across the tail." },
];

export function WalkAround() {
  const [on, setOn] = useState(2);
  return (
    <section className="relative flex h-[calc(100svh-2.5rem)] min-h-[34rem] flex-col justify-between overflow-clip" aria-label="Walk around the car">
      {views.map((v, i) => (
        <Image key={v.id} src={v.src} alt={i === on ? v.alt : ""} aria-hidden={i !== on} sizes="(max-aspect-ratio: 1/1) 180vw, 100vw" loading={i === 2 ? "eager" : "lazy"} fetchPriority={i === 2 ? "high" : "auto"}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,scale] duration-700 ease-out ${i === on ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"}`} />
      ))}
      <div className="relative flex items-start justify-between px-5 pt-6 md:px-10 md:pt-8">
        <h1 className="text-[clamp(2.75rem,8.6vw,9.5rem)] font-light leading-[0.85] tracking-[-0.035em] [font-stretch:125%]">Corvane</h1>
        <a href="#viewing" className="mt-1 hidden border-b border-[#FF2A1F] pb-1 md:block">Private viewing</a>
      </div>
      <div className="relative flex flex-wrap items-end justify-between gap-6 bg-gradient-to-t from-[#050607] to-transparent px-5 pb-7 pt-16 md:px-10">
        <div role="group" aria-label="Viewpoint" className="flex">
          {views.map((v, i) => (
            <button key={v.id} type="button" aria-pressed={i === on} onClick={() => setOn(i)}
              className={`h-12 cursor-pointer border-t-2 pr-8 text-left transition-colors duration-300 md:pr-16 ${i === on ? "border-[#FF2A1F] text-[#E6EEF2]" : "border-[#E6EEF2]/25 text-[#A9B4BA] hover:text-[#E6EEF2]"}`}>
              {v.id}
            </button>
          ))}
        </div>
        <p className="max-w-[26ch] text-[#A9B4BA] max-md:hidden">Model Two. An electric fastback, shown after hours.</p>
      </div>
    </section>
  );
}
