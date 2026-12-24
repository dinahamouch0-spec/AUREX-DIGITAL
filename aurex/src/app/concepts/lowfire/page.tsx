import type { Metadata } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import plate from "@/assets/lowfire-plate.jpg";
import wide from "@/assets/lowfire-wide.jpg";
import { ConceptBar } from "@/components/concept-bar";
import { Reserve } from "./reserve";

const bric = localFont({ src: "../../../fonts/bricolage.woff2", variable: "--font-c", weight: "400 800", display: "swap" });

export const metadata: Metadata = { title: "Lowfire, restaurant concept", description: "A fictional restaurant website designed by AUREX." };

const menu = [
  ["Scallops, burnt orange butter", 16], ["Leeks left in the ashes", 11], ["Lamb shoulder, nine hours", 27], ["Whole sea bream, bay smoke", 24], ["Flatbread from the hearth", 5], ["Persimmon, cold cream", 9],
] as const;

export default function Lowfire() {
  return (
    <div className={`${bric.variable} bg-[#B8330F] text-[#F9EEE3] [font-family:var(--font-c)]`}>
      <ConceptBar slug="lowfire" name="Lowfire" />
      <main>
        <section className="relative">
          <h1 className="px-4 pt-6 text-[25.5vw] font-extrabold leading-[0.78] tracking-[-0.065em] md:px-8 md:pt-8">Lowfire</h1>
          <div className="mt-[4vw] flex flex-wrap items-end justify-between gap-6 px-5 md:px-10">
            <p className="max-w-[24ch] text-[clamp(1.35rem,2.1vw,2.1rem)] font-medium leading-tight">We light the fire at noon. Dinner is ready when it is ready.</p>
            <a href="#reserve" className="flex h-14 items-center bg-[#F9EEE3] px-7 text-lg font-bold text-[#7A1C06] transition-colors duration-300 hover:bg-[#7A1C06] hover:text-[#F9EEE3]">Reserve a table</a>
          </div>
          <Image src={wide} alt="A dinner table in evening sun with scallops, wine and oranges." sizes="100vw" loading="eager" fetchPriority="high" placeholder="blur" className="mt-8 h-[62svh] w-full object-cover md:mt-10 md:h-[84svh]" />
        </section>
        <section className="px-5 py-20 md:px-10 md:py-36" aria-labelledby="menu-h">
          <h2 id="menu-h" className="mb-8 text-xl font-medium">On the fire tonight</h2>
          <ul>
            {menu.map(([d, p]) => (
              <li key={d} className="flex items-baseline justify-between gap-6 border-t-2 border-[#F9EEE3]/35 py-4 text-[clamp(1.6rem,4.9vw,5rem)] font-bold leading-[1.02] tracking-[-0.04em] md:py-5" data-reveal="rise">
                <span>{d}</span><span className="font-medium">{p}</span>
              </li>
            ))}
          </ul>
        </section>
        <section id="reserve" className="grid bg-[#7A1C06] md:grid-cols-2">
          <Image src={plate} alt="Scallops on a white plate, from above." sizes="(min-width: 768px) 50vw, 100vw" placeholder="blur" className="h-full max-h-svh w-full object-cover" />
          <Reserve />
        </section>
        <p className="px-5 py-10 md:px-10">Open Wednesday to Sunday, from six. Lowfire is fictional, so the kitchen is always closed.</p>
      </main>
    </div>
  );
}
