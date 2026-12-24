import type { Metadata } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import detail from "@/assets/corvane-detail.jpg";
import { ConceptBar } from "@/components/concept-bar";
import { WalkAround } from "./walk-around";

const saira = localFont({ src: "../../../fonts/saira.woff2", variable: "--font-c", weight: "300 600", declarations: [{ prop: "font-stretch", value: "100% 125%" }], display: "swap" });

export const metadata: Metadata = { title: "Corvane, automotive concept", description: "A fictional car showroom designed by AUREX." };

const specs = [
  ["Range", "610 km"], ["0 to 100 km/h", "3.9 s"], ["Power", "440 kW"], ["Drag coefficient", "0.21"], ["Length", "4,720 mm"],
];

export default function Corvane() {
  return (
    <div className={`${saira.variable} bg-[#050607] text-[#E6EEF2] [font-family:var(--font-c)]`}>
      <ConceptBar slug="corvane" name="Corvane" />
      <main>
        <WalkAround />
        <section className="grid gap-12 px-5 py-28 md:grid-cols-12 md:px-10 md:py-44">
          <p className="text-[clamp(1.6rem,3.1vw,3.25rem)] font-light leading-[1.18] tracking-[-0.02em] md:col-span-8" data-reveal="rise">
            No grille to frown with. No badge to shout with. One line of light at each end, and a roof that never stops moving between them.
          </p>
        </section>
        <section className="grid md:grid-cols-12">
          <div className="overflow-clip md:col-span-6" data-reveal="mask">
            <Image src={detail} alt="Rear corner of the car with one red light line." sizes="(min-width: 768px) 50vw, 100vw" placeholder="blur" className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-end px-5 pt-14 md:col-span-5 md:col-start-8 md:px-0 md:pr-10">
            <h2 className="text-[clamp(2rem,3.6vw,3.75rem)] font-light leading-none [font-stretch:125%]">Model Two</h2>
            <dl className="mt-10">
              {specs.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between border-t border-[#E6EEF2]/20 py-4">
                  <dt className="text-[#A9B4BA]">{k}</dt><dd className="text-2xl font-light tabular-nums [font-stretch:115%] md:text-3xl">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-sm text-[#A9B4BA]">Fictional figures for a fictional car.</p>
          </div>
        </section>
        <section id="viewing" className="px-5 py-28 md:px-10 md:py-48">
          <h2 className="max-w-[13ch] text-[clamp(2.5rem,7.5vw,8rem)] font-light leading-[0.96] tracking-[-0.03em] [font-stretch:125%]" data-reveal="rise">See it with the lights off.</h2>
          <p className="mt-8 max-w-[44ch] text-lg text-[#A9B4BA]" data-reveal="rise">Private viewings are held after closing, one guest at a time. In a real showroom, this is where the calendar would open.</p>
          <span className="mt-10 block h-[3px] w-full bg-[#FF2A1F]" data-reveal="rule" />
        </section>
      </main>
    </div>
  );
}
