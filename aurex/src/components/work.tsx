import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { projects, type Project } from "@/content/projects";
import { Laptop, Phone } from "./devices";
import { Parallax } from "./parallax";
import { Arrow, at, Words } from "./ui";

const [serac, corvane, lowfire] = projects;

function Scene({ p, className, sizes, amount = 5 }: { p: Project; className: string; sizes: string; amount?: number }) {
  return (
    <div data-reveal="mask" className={className}>
      <ViewTransition name={`scene-${p.slug}`} default="none" share="auto">
        <div className="scene h-full">
          <Parallax amount={amount} className="h-full">
            <Image src={p.scene.src} alt={p.scene.alt} sizes={sizes} placeholder="blur" style={{ transform: `scale(${1.02 + amount / 50})` }} className="h-full w-full object-cover" />
          </Parallax>
        </div>
      </ViewTransition>
    </div>
  );
}

function Caption({ p, className = "" }: { p: Project; className?: string }) {
  return (
    <div className={className}>
      <p className="text-ash" data-reveal="rise">Concept project. {p.kind}</p>
      <h3 className="display mt-3 text-[clamp(3rem,7.4vw,8rem)] leading-[0.95]" data-reveal="words"><Words>{p.name}</Words></h3>
      <p className="lead mt-5 max-w-[32ch] text-paper/85" data-reveal="rise">{p.line}</p>
      <Link href={`/work/${p.slug}`} className="link mt-5" data-reveal="rise" style={at(1)}>
        <span className="t">See the {p.name} concept</span><Arrow />
      </Link>
    </div>
  );
}

export function Work() {
  return (
    <section id="work" aria-labelledby="work-h" className="pt-[var(--section)]">
      <div className="gutter mb-14 grid gap-6 md:mb-24 md:grid-cols-12 md:items-end">
        <h2 id="work-h" className="display display-2 md:col-span-7" data-reveal="words"><Words>Three worlds, built to show what we mean.</Words></h2>
        <p className="max-w-[42ch] text-ash md:col-span-4 md:col-start-9" data-reveal="rise">
          These are self-initiated concepts, not client work. Every scene was modelled and lit by us, and every site is live to explore.
        </p>
      </div>

      {/* Sérac: a flood of cold light across the full width */}
      <article className="project relative">
        <Scene p={serac} className="h-[62svh] md:h-[92svh]" sizes="100vw" />
        <div className="gutter grid md:grid-cols-12">
          <Laptop shot={serac.desktop} alt="The Sérac concept store on a laptop." sizes="(min-width: 768px) 56vw, 92vw" className="relative z-10 -mt-[22vw] md:col-span-7 md:-mt-[19vw]" />
          <Caption p={serac} className="pt-12 md:col-span-4 md:col-start-9 md:pt-14" />
        </div>
      </article>

      {/* Corvane: the car sits in the same darkness as the page */}
      <article className="project relative mt-[var(--section)]">
        <Scene p={corvane} className="h-[44svh] md:h-auto md:aspect-[2.3/1]" sizes="100vw" amount={2} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink to-transparent" />
        <div className="gutter relative grid md:grid-cols-12 md:items-end">
          <Caption p={corvane} className="order-2 pt-12 md:order-1 md:col-span-5 md:pr-6 md:pt-10" />
          <Laptop shot={corvane.desktop} alt="The Corvane concept showroom on a laptop." sizes="(min-width: 768px) 56vw, 92vw" className="order-1 -mt-10 md:order-2 md:-mt-[9vw] md:col-span-7" />
        </div>
      </article>

      {/* Lowfire: one tall window onto the table, phone in hand */}
      <article className="project gutter relative mt-[var(--section)] grid items-end md:grid-cols-12 md:pl-0">
        <Scene p={lowfire} className="h-[78svh] max-md:-mx-[var(--gutter)] md:col-span-7 md:h-[118svh]" sizes="(min-width: 768px) 58vw, 100vw" />
        <Phone shot={lowfire.phone} alt="The Lowfire concept menu on a phone." sizes="(min-width: 768px) 22vw, 56vw" className="relative z-10 w-[56vw] max-md:-mt-[52vw] max-md:ml-auto md:absolute md:left-[47vw] md:top-[10svh] md:w-[min(22vw,38svh)]" />
        <Caption p={lowfire} className="pt-12 md:col-span-4 md:col-start-9 md:pb-6" />
      </article>
    </section>
  );
}
