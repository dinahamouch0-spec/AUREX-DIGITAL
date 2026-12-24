import type { Metadata } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import bag from "@/assets/serac-bag.jpg";
import detail from "@/assets/serac-detail.jpg";
import gown from "@/assets/serac-gown.jpg";
import wide from "@/assets/serac-wide.jpg";
import { ConceptBar } from "@/components/concept-bar";
import { BagProvider, BagButton, Buy } from "./bag";

const bodoni = localFont({ src: "../../../fonts/bodoni-moda.woff2", variable: "--font-c", weight: "400 500", display: "swap" });

export const metadata: Metadata = { title: "Sérac, fashion concept", description: "A fictional luxury fashion store designed by AUREX." };

const serif = "[font-family:var(--font-c)] font-normal";

export default function Serac() {
  return (
    <div className={`${bodoni.variable} bg-[#D5DADB] text-[#0E1112] [color-scheme:light]`}>
      <ConceptBar slug="serac" name="Sérac" />
      <BagProvider>
        <header className="sticky top-0 z-20 flex items-center justify-between bg-[#D5DADB] px-5 py-3 md:px-10">
          <nav aria-label="Store" className="flex gap-6 text-[0.95rem] md:gap-8">
            <a href="#gown" className="py-2 hover:underline">Dress</a><a href="#bag" className="py-2 hover:underline">Bag</a>
          </nav>
          <a href="#top" className={`${serif} absolute left-1/2 -translate-x-1/2 text-2xl tracking-tight`}>Sérac</a>
          <BagButton />
        </header>
        <main id="top">
          <section className="relative">
            <Image src={wide} alt="Ivory pleated gown and black handbag among pale stone blocks." sizes="100vw" loading="eager" fetchPriority="high" placeholder="blur" className="h-[calc(100svh-6.5rem)] w-full object-cover object-[62%_50%]" />
            <h1 className={`${serif} pointer-events-none absolute bottom-[-0.14em] left-[0.04em] text-[29vw] leading-[0.8] tracking-[-0.05em] text-[#F2EFE8] mix-blend-normal md:text-[24vw]`}>Sérac</h1>
          </section>
          <section className="grid gap-8 px-5 py-24 md:grid-cols-12 md:px-10 md:py-40">
            <p className={`${serif} text-[clamp(1.75rem,3.4vw,3.5rem)] leading-[1.12] tracking-[-0.02em] md:col-span-9`} data-reveal="rise">
              A sérac is a tower of ice, shaped by its own weight. The winter pieces are cut the same way. The cloth falls, and we follow.
            </p>
          </section>
          <Product id="gown" img={gown} alt="Full length ivory gown with narrow pleats, on a stone plinth." name="Column gown" price="$1,480" text="Narrow pleats released from the waist to a hem that settles on the floor. Heavy silk, open neckline, no fastenings in sight." options={["34", "36", "38", "40", "42"]} label="Size" />
          <section className="relative overflow-clip">
            <Image src={detail} alt="Pleats of the gown in close view." sizes="100vw" placeholder="blur" className="h-[90svh] w-full object-cover md:h-[110svh]" />
          </section>
          <Product flip id="bag" img={bag} alt="Black structured handbag on a stone block." name="Block bag" price="$920" text="One piece of calfskin, folded and closed with a single bar. Stands on its own, like everything else in the collection." options={["Small", "Medium"]} label="Size" />
        </main>
        <footer className="flex flex-wrap justify-between gap-4 px-5 pb-8 pt-24 text-[0.95rem] md:px-10">
          <span className={`${serif} text-3xl`}>Sérac</span><span className="self-end">Demonstration store. Nothing here can be bought.</span>
        </footer>
      </BagProvider>
    </div>
  );
}

function Product(p: { id: string; img: typeof gown; alt: string; name: string; price: string; text: string; options: string[]; label: string; flip?: boolean }) {
  return (
    <section id={p.id} className="grid scroll-mt-14 md:grid-cols-2">
      <div className={`overflow-clip ${p.flip ? "md:order-2" : ""}`} data-reveal="mask">
        <Image src={p.img} alt={p.alt} sizes="(min-width: 768px) 50vw, 100vw" placeholder="blur" className="h-full w-full object-cover md:min-h-svh" />
      </div>
      <div className="flex flex-col justify-end px-5 py-14 md:px-10 md:py-16 lg:px-[7vw]">
        <h2 className={`${serif} text-[clamp(3rem,6vw,6.5rem)] leading-[0.95] tracking-[-0.035em]`}>{p.name}</h2>
        <p className="mt-6 max-w-[40ch] text-lg leading-relaxed">{p.text}</p>
        <Buy id={p.id} name={p.name} price={p.price} options={p.options} label={p.label} />
      </div>
    </section>
  );
}
