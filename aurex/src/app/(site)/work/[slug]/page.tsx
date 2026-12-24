import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Laptop, Phone } from "@/components/devices";
import { Cta, Words, at } from "@/components/ui";
import { site } from "@/config/site";
import { getProject, projects } from "@/content/projects";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  return {
    title: `${p.name}, ${p.kind.toLowerCase()} concept`,
    description: `A self-initiated concept by AUREX. ${p.line}`,
    openGraph: { images: [{ url: p.images[1].src.src, alt: p.images[1].alt }] },
    ...(site.url && { alternates: { canonical: `/work/${p.slug}` } }),
  };
}

export default async function Case({ params }: Props) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];

  return (
    <article>
      <header className="gutter pb-10 pt-36 md:pt-44">
        <p className="enter text-ash">Concept project. {p.kind}</p>
        <h1 className="hero-w display mt-3 text-[clamp(3.5rem,13vw,14rem)] leading-[0.92]"><Words>{p.name}</Words></h1>
        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <p className="enter lead max-w-[36ch] text-paper/85" style={at(3)}>{p.line}</p>
          <div className="enter" style={at(5)}><Cta href={`/concepts/${p.slug}`}>Open the live concept</Cta></div>
        </div>
      </header>
      <ViewTransition name={`scene-${p.slug}`} default="none" share="auto">
        <div className="h-[60svh] overflow-clip md:h-[88svh]">
          <Image src={p.scene.src} alt={p.scene.alt} sizes="100vw" loading="eager" fetchPriority="high" placeholder="blur" className="h-full w-full object-cover" />
        </div>
      </ViewTransition>

      <section className="section gutter grid gap-8 md:grid-cols-12">
        <h2 className="display display-2 md:col-span-7" data-reveal="rise">{p.question}</h2>
        <p className="lead max-w-[44ch] text-paper/80 md:col-span-5 md:pt-2" data-reveal="rise" style={at(1)}>{p.answer}</p>
      </section>

      <section aria-label="Screens" className="gutter relative">
        <Laptop shot={p.desktop} alt={`The ${p.name} concept on a laptop.`} sizes="(min-width: 768px) 76vw, 92vw" className="md:w-[82%]" />
        <Phone shot={p.phone} alt={`The ${p.name} concept on a phone.`} sizes="(min-width: 768px) 20vw, 44vw" className="absolute -bottom-12 right-[var(--gutter)] w-[34vw] md:-bottom-24 md:w-[19vw]" />
      </section>

      <section className="gutter pt-40 md:pt-64" aria-label="Decisions">
        <div className="grid gap-14 md:grid-cols-12 md:gap-x-10">
          <div className="overflow-clip md:col-span-5" data-reveal="mask">
            <Image src={p.images[0].src} alt={p.images[0].alt} sizes="(min-width: 768px) 40vw, 92vw" placeholder="blur" className="aspect-[4/5] h-full w-full object-cover" />
          </div>
          <ol className="md:col-span-6 md:col-start-7 md:self-end">
            {p.decisions.map((d) => (
              <li key={d.title} className="border-t border-line py-7 md:py-9" data-reveal="rise">
                <h3 className="text-2xl font-medium tracking-tight" style={{ fontStretch: "112%" }}>{d.title}</h3>
                <p className="mt-3 max-w-[46ch] text-paper/75">{d.body}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-20 overflow-clip md:mt-36" data-reveal="mask">
          <Image src={p.images[1].src} alt={p.images[1].alt} sizes="92vw" placeholder="blur" className="aspect-[4/3] w-full object-cover md:aspect-[2/1]" />
        </div>
      </section>

      <section className="section gutter grid gap-14 md:grid-cols-12" aria-label="Colour and type">
        <dl className="flex h-56 md:col-span-7 md:h-72">
          {p.palette.map((c, i) => (
            <div key={c.hex} className={`flex flex-col justify-end border border-line p-3 text-sm md:p-5 ${i === 0 ? "flex-[2.4]" : "flex-1"}`} style={{ background: c.hex, color: light(c.hex) ? "#080808" : "#f5f5f5" }}>
              <dt className="max-md:sr-only">{c.name}</dt><dd className="max-md:text-xs">{c.hex}</dd>
            </div>
          ))}
        </dl>
        <div className="self-end md:col-span-4 md:col-start-9">
          <p className="text-2xl font-medium">{p.type.name}</p>
          <p className="mt-3 max-w-[36ch] text-paper/75">{p.type.note}</p>
        </div>
      </section>

      <Link href={`/work/${next.slug}`} className="group gutter block border-t border-line py-14 outline-offset-[-8px] transition-colors duration-300 hover:bg-coal md:py-20">
        <span className="text-ash">Next concept</span>
        <span className="display mt-2 block text-[clamp(3rem,9vw,9rem)] transition-transform duration-500 ease-out group-hover:translate-x-3">{next.name}</span>
      </Link>
    </article>
  );
}

function light(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 120;
}
