"use client";

import Link from "next/link";
import { useState } from "react";
import { services, type ServiceId } from "@/content/offer";
import { Arrow, at } from "./ui";

const n = (i: number) => ({ "--n": i }) as React.CSSProperties;
const L = ({ d, i = 0, gold = false }: { d: string; i?: number; gold?: boolean }) => (
  <path className="draw" pathLength={1} d={d} style={n(i)} stroke={gold ? "#D4AF37" : "rgb(245 245 245 / .5)"} />
);

/* Working drawings, one per service, all on the same 320 x 200 sheet. */
const drawings: Record<ServiceId, React.ReactNode> = {
  web: (
    <>
      <L d="M20 10H300V190H20Z" /><L d="M20 34H300" i={1} /><L d="M36 22H76M220 22H284" i={2} />
      <L d="M160 58L236.8 179H20" i={3} gold /><L d="M160 58L83.2 179" i={4} gold /><L d="M160 122L196 179M160 122L124 179" i={5} gold />
      <L d="M36 60H104M36 72H92M36 84H98" i={5} />
    </>
  ),
  commerce: (
    <>
      <L d="M20 10H104V100H20Z" /><L d="M118 10H202V100H118Z" i={1} /><L d="M216 10H300V100H216Z" i={2} />
      <L d="M42 80L62 48L82 80Z" i={2} /><L d="M140 80L160 48L180 80Z" i={3} gold /><L d="M238 80L258 48L278 80Z" i={4} />
      <L d="M160 100V146H250" i={5} gold /><L d="M243 139L250 146L243 153" i={7} gold /><L d="M264 130H300V162H264Z" i={7} />
      <L d="M20 116H70M20 128H56M216 116H250" i={4} /><L d="M20 190H300" i={6} />
    </>
  ),
  landing: (
    <>
      <L d="M20 190L140 10" /><L d="M300 190L180 10" i={1} /><L d="M48 176H272" i={2} /><L d="M66 148H254" i={3} /><L d="M85 120H235" i={4} /><L d="M104 92H216" i={5} /><L d="M122 64H198" i={6} />
      <L d="M160 190V34" i={4} gold /><L d="M150 44L160 34L170 44" i={8} gold /><L d="M140 10H180" i={8} gold />
    </>
  ),
  maintenance: (
    <>
      <L d="M20 190H300" /><L d="M20 150H300M20 110H300M20 70H300M20 30H300" i={1} />
      <L d="M20 130H84L98 92L116 158L130 130H176L190 108L204 144L214 130H300" i={3} gold />
      <L d="M20 184V190M48 184V190M76 184V190M104 184V190M132 184V190M160 184V190M188 184V190M216 184V190M244 184V190M272 184V190M300 184V190" i={2} />
      <circle className="fill" cx="300" cy="130" r="4" fill="#D4AF37" stroke="none" />
    </>
  ),
};

const inquiryType: Record<ServiceId, string> = { web: "business", commerce: "ecommerce", landing: "landing", maintenance: "maintenance" };

export function Services() {
  const [open, setOpen] = useState<ServiceId | null>("web");
  return (
    <section id="services" className="section gutter" aria-labelledby="services-h">
      <div className="mb-14 grid gap-6 md:mb-20 md:grid-cols-12 md:items-end">
        <h2 id="services-h" className="display display-2 md:col-span-7" data-reveal="rise">Four things, done properly.</h2>
        <p className="max-w-[40ch] text-ash md:col-span-4 md:col-start-9" data-reveal="rise" style={at(1)}>
          Design, build, launch and care. Open one to see what it covers.
        </p>
      </div>
      <ul className="border-b border-line">
        {services.map((s, i) => {
          const on = open === s.id;
          return (
            <li key={s.id} className="svc border-t border-line" data-open={on} data-reveal="rise" style={at(i)}>
              <h3>
                <button type="button" aria-expanded={on} aria-controls={`svc-${s.id}`} onClick={() => setOpen(on ? null : s.id)}
                  className="grid w-full cursor-pointer grid-cols-[2.5rem_1fr_auto] items-center py-6 text-left md:grid-cols-12 md:py-9">
                  <span className="quiet text-lg text-gold md:col-span-1 md:text-xl">{s.no}</span>
                  <span className={`svc-title display block text-[clamp(1.25rem,3.3vw,3.375rem)] leading-[1.08] md:col-span-10 ${on ? "" : "text-paper/80"}`}>{s.title}</span>
                  <svg className="svc-plus justify-self-end" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" stroke="currentColor" strokeWidth="1.5"><path d="M12 1v22M1 12h22" /></svg>
                </button>
              </h3>
              <div id={`svc-${s.id}`} className="svc-panel">
                <div>
                  <div className="grid gap-10 pb-12 pt-2 md:grid-cols-12 md:pb-16">
                    <div className="md:col-span-4 md:col-start-2">
                      <p className="lead max-w-[36ch]">{s.summary}</p>
                      <Link href={`/?type=${inquiryType[s.id]}#start`} className="link mt-6"><span className="t">Ask about this</span><Arrow /></Link>
                    </div>
                    <ul className="self-start text-ash md:col-span-3">
                      {s.includes.map((x) => <li key={x} className="border-b border-line py-2.5 first:pt-0 last:border-0">{x}</li>)}
                    </ul>
                    <svg viewBox="0 0 320 200" className="w-full max-w-md md:col-span-3 md:col-start-10" fill="none" strokeWidth="1.25" aria-hidden="true">{drawings[s.id]}</svg>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
