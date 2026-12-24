import Link from "next/link";
import { pricing } from "@/content/offer";
import { Arrow, at } from "./ui";

const heights = ["lg:min-h-[23rem]", "lg:min-h-[29rem]", "lg:min-h-[35rem]"];

const Price = ({ v, className }: { v: number; className: string }) => (
  <span className="flex items-baseline gap-2.5">
    <span className="quiet text-lg text-ash">from</span>
    <span className={`display ${className}`}>${v}</span>
  </span>
);

/** Three builds rise with scope. Maintenance is the ground they stand on. */
export function Pricing() {
  return (
    <section id="pricing" className="section gutter" aria-labelledby="pricing-h">
      <div className="grid gap-y-14 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-3 lg:pb-12">
          <h2 id="pricing-h" className="display display-2" data-reveal="rise">Clear starting points.</h2>
          <p className="mt-6 max-w-[32ch] text-ash" data-reveal="rise" style={at(1)}>Scope sets the final figure. These are where each kind of project begins.</p>
        </div>
        <ul className="grid lg:col-span-9 lg:grid-cols-3 lg:items-end">
          {pricing.builds.map((b, i) => (
            <li key={b.type} data-reveal="mask" style={at(i * 2)} className="group relative border-l border-t border-line lg:last:border-r">
              <Link href={`/?type=${b.type}#start`} className={`flex flex-col justify-between gap-10 p-6 outline-offset-[-6px] transition-colors duration-300 hover:bg-coal lg:p-8 ${heights[i]}`}>
                <span>
                  <Price v={b.price} className="text-[clamp(3rem,4.6vw,4.75rem)]" />
                  <span className="absolute -top-px left-0 h-px w-full origin-left scale-x-0 bg-gold transition-transform duration-500 ease-out group-hover:scale-x-100" />
                </span>
                <span className="block">
                  <strong className="block text-xl font-medium">{b.name}</strong>
                  <span className="mt-2 block max-w-[28ch] text-ash">{b.note}</span>
                  <span className="mt-5 flex items-center gap-3 text-gold">Start here <Arrow className="transition-transform duration-300 group-hover:translate-x-1.5" /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link href={`/?type=${pricing.care.type}#start`} data-reveal="rise" className="group grid items-center gap-x-10 gap-y-5 bg-gold p-6 text-ink lg:grid-cols-12 lg:px-8 lg:py-7">
        <span className="flex items-baseline gap-2.5 lg:col-span-3">
          <span className="quiet text-lg">from</span><span className="display text-5xl">${pricing.care.price}</span><span className="quiet text-lg">a month</span>
        </span>
        <strong className="text-xl font-medium lg:col-span-3">{pricing.care.name}</strong>
        <span className="max-w-[48ch] lg:col-span-5">{pricing.care.note}</span>
        <Arrow className="transition-transform duration-300 group-hover:translate-x-1.5 lg:justify-self-end" />
      </Link>
    </section>
  );
}
