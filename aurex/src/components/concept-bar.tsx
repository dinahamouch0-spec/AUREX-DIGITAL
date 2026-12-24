import Link from "next/link";
import { Mark } from "./logo";

/** Every concept page says what it is before it says anything else. */
export const ConceptBar = ({ slug, name }: { slug: string; name: string }) => (
  <aside aria-label="About this page" className="concept-bar flex flex-wrap items-center justify-between gap-x-6 bg-ink px-5 py-1 text-sm text-paper md:px-10">
    <span className="flex items-center gap-3 py-1.5"><Mark className="h-3.5 shrink-0 text-gold" />{name} is a fictional concept by AUREX.</span>
    <Link href={`/work/${slug}`} className="py-1.5 underline underline-offset-4">Back to the case</Link>
  </aside>
);
