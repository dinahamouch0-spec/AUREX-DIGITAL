import Image from "next/image";
import tower from "@/assets/tower.jpg";
import { principles } from "@/content/offer";
import { Parallax } from "./parallax";
import { at, Words } from "./ui";

export function About() {
  return (
    <section id="about" className="pb-[var(--section)]" aria-labelledby="about-h">
      <div className="grid md:grid-cols-12">
        <div className="relative md:col-span-5">
          <div data-reveal="mask" className="overflow-clip">
            <Parallax amount={5} className="aspect-[4/5] md:aspect-auto md:h-[min(120vh,78vw)]">
              <Image src={tower} alt="Three dark glass towers seen from street level at dusk, a few windows lit." sizes="(min-width: 768px) 42vw, 100vw" placeholder="blur" className="h-full w-full scale-[1.12] object-cover" />
            </Parallax>
          </div>
        </div>
        <div className="gutter flex flex-col justify-end pt-14 md:col-span-7 md:pl-[8vw] md:pt-0">
          <h2 id="about-h" className="display display-2" data-reveal="words"><Words>AUREX is an independent digital studio.</Words></h2>
          <p className="lead mt-8 max-w-[44ch] text-paper/80" data-reveal="rise">
            We design and build websites for businesses that take themselves seriously. Strategy, design and code are treated as one piece of work, so the idea survives all the way to the browser.
          </p>
          <dl className="mt-14 md:mt-20">
            {principles.map((p, i) => (
              <div key={p.term} data-reveal="rise" style={at(i)} className="grid gap-x-8 gap-y-1 border-t border-line py-5 lg:grid-cols-[11rem_1fr]">
                <dt className="font-semibold">{p.term}</dt>
                <dd className="max-w-[46ch] text-ash">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
