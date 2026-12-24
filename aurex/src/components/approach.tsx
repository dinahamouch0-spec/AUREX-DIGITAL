"use client";

import { LazyMotion, domAnimation, useScroll, useTransform, type MotionValue } from "motion/react";
import * as m from "motion/react-m";
import { useRef } from "react";
import { stages } from "@/content/offer";
import { MARK_INNER, MARK_OUTER } from "./logo";

const POINTS = [[96, 0], [192, 151.6], [169.4, 151.6], [96, 35.8], [22.6, 151.6], [0, 151.6], [96, 81.6], [140.3, 151.6], [118.7, 151.6], [96, 115.8], [73.3, 151.6], [51.7, 151.6]];
const GUIDES = ["M96 -26V176", "M-30 151.6H222", "M-20.5 184L110.5 -22.9", "M212.5 184L81.5 -22.9", "M2.1 184L118.7 0", "M189.9 184L73.3 0"];

function Guide({ d, i, p }: { d: string; i: number; p: MotionValue<number> }) {
  const len = useTransform(p, [0.02 + i * 0.025, 0.16 + i * 0.025], [0, 1]);
  return <m.path d={d} style={{ pathLength: len }} stroke="rgb(245 245 245 / .3)" strokeWidth=".45" />;
}

/** The monogram is surveyed, drawn, then built as you read the three stages. */
export function Approach() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start 75%", "end 85%"] });
  const points = useTransform(p, [0.14, 0.3], [0, 1]);
  const outline = useTransform(p, [0.36, 0.64], [0, 1]);
  const survey = useTransform(p, [0.66, 0.9], [1, 0.35]);
  const rise = useTransform(p, [0.68, 0.94], [151.6, 0]);

  return (
    <LazyMotion features={domAnimation} strict>
      <section className="bg-coal" aria-labelledby="approach-h">
        <div ref={ref} className="gutter md:grid md:grid-cols-12">
          <div className="sticky top-0 z-10 flex h-[46svh] items-end bg-coal pb-4 pt-20 md:col-span-6 md:h-[min(100svh,54rem)] md:items-center md:pb-0">
            <svg viewBox="-34 -30 260 218" className="h-full w-full md:h-[72%]" fill="none" role="img" aria-label="The AUREX monogram being surveyed, outlined and finally built in solid gold.">
              <defs>
                <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F0D27A" /><stop offset=".45" stopColor="#D4AF37" /><stop offset="1" stopColor="#A67C22" /></linearGradient>
                <clipPath id="build"><m.rect x="0" width="192" height="152" style={{ y: rise }} /></clipPath>
              </defs>
              <m.g style={{ opacity: survey }}>
                {GUIDES.map((d, i) => <Guide key={d} d={d} i={i} p={p} />)}
                <m.g style={{ opacity: points }}>
                  {POINTS.map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 2.4} ${y}h4.8M${x} ${y - 2.4}v4.8`} stroke="#D4AF37" strokeWidth=".7" />)}
                </m.g>
              </m.g>
              <path d={MARK_OUTER + MARK_INNER} fill="url(#metal)" clipPath="url(#build)" />
              <m.path d={MARK_OUTER} style={{ pathLength: outline }} stroke="#F5F5F5" strokeWidth=".8" />
              <m.path d={MARK_INNER} style={{ pathLength: outline }} stroke="#F5F5F5" strokeWidth=".8" />
            </svg>
          </div>
          <div className="md:col-span-5 md:col-start-8">
            <h2 id="approach-h" className="sr-only">Our approach</h2>
            <ol>
              {stages.map((s) => (
                <li key={s.title} className="flex min-h-[52svh] flex-col justify-center py-10 md:min-h-[min(100svh,54rem)]">
                  <h3 className="display text-[clamp(2.75rem,5.6vw,6rem)]" data-reveal="rise">{s.title}</h3>
                  <p className="lead mt-6 max-w-[34ch] text-paper/80" data-reveal="rise">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </LazyMotion>
  );
}
