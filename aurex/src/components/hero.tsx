import { getImageProps } from "next/image";
import tall from "@/assets/hero-tall.jpg";
import wide from "@/assets/hero-wide.jpg";
import { HeroLight } from "./hero-light";
import { at, Cta, TextLink, Words } from "./ui";

export function Hero() {
  const alt = "The AUREX monogram as monumental brushed-gold architecture, with a passage of dark frames receding behind it.";
  const w = getImageProps({ src: wide, alt, sizes: "100vw", quality: 85, loading: "eager", fetchPriority: "high" }).props;
  const t = getImageProps({ src: tall, alt, sizes: "100vw", quality: 85 }).props;
  return (
    <section aria-label="Introduction" className="relative flex min-h-[max(100svh,38rem)] flex-col justify-end overflow-clip bg-[#000]">
      <div className="stage">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={t.srcSet} sizes={t.sizes} />
          <img {...w} alt={alt} />
        </picture>
        <HeroLight />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink to-transparent" />
      <div className="gutter relative pb-8 md:pb-14">
        <h1 className="hero-w">
          <span className="quiet block max-w-[14ch] text-[clamp(1.75rem,3.7vw,4.25rem)] leading-[1.04] text-paper/75 max-md:max-w-none">
            <Words>We don’t just build websites.</Words>
          </span>{" "}
          <span className="display display-1 mt-2 block max-w-[8ch] md:mt-4">
            <Words from={5}>We build presence.</Words>
          </span>
        </h1>
        <div className="mt-6 flex flex-col gap-6 md:mt-9 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="enter lead max-w-[34ch] text-paper/85" style={at(6)}>
              AUREX creates refined digital experiences that turn ambition into impact.
            </p>
            <div className="enter mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 md:mt-8" style={at(8)}>
              <Cta href="#work">Explore our work</Cta>
              <TextLink href="#start">Start a project</TextLink>
            </div>
          </div>
          <a href="#work" className="cue enter hidden items-end gap-4 text-sm text-paper md:flex" style={at(12)}>
            Scroll
            <span className="block h-16 w-px overflow-hidden bg-line"><i className="block h-full w-px bg-gold" /></span>
          </a>
        </div>
      </div>
    </section>
  );
}
