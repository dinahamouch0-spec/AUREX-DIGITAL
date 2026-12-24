import { ContactLinks } from "./contact-links";
import { InquiryForm } from "./inquiry-form";
import { MARK_INNER, MARK_OUTER } from "./logo";
import { at, Words } from "./ui";

export function Start() {
  return (
    <section id="start" className="relative overflow-clip bg-coal" aria-labelledby="start-h">
      {/* The monogram at building scale, only its edges catching light. */}
      <svg viewBox="0 0 192 151.6" className="pointer-events-none absolute -right-[18vw] top-0 w-[92vw] max-md:-right-[60vw] max-md:w-[180vw]" fill="none" aria-hidden="true">
        <defs><linearGradient id="edge" x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#D4AF37" stopOpacity=".6" /><stop offset=".6" stopColor="#D4AF37" stopOpacity=".07" /><stop offset="1" stopColor="#D4AF37" stopOpacity="0" /></linearGradient></defs>
        <path d={MARK_OUTER + MARK_INNER} stroke="url(#edge)" strokeWidth=".18" />
      </svg>
      <div className="section gutter relative">
        <h2 id="start-h" className="display max-w-[11ch] text-[clamp(2.5rem,8.2vw,9rem)]" data-reveal="words"><Words>Your next chapter starts here.</Words></h2>
        <div className="mt-16 grid gap-14 md:mt-28 md:grid-cols-12">
          <div className="md:col-span-4" data-reveal="rise">
            <p className="lead max-w-[28ch] text-paper/80">Tell us what you are building and what it has to achieve. A few honest lines are enough.</p>
            <ContactLinks className="mt-8 flex flex-col items-start" />
          </div>
          <div className="md:col-span-7 md:col-start-6" data-reveal="rise" style={at(1)}><InquiryForm /></div>
        </div>
      </div>
    </section>
  );
}
