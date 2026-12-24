import Link from "next/link";
import { nav, site } from "@/config/site";
import { projects } from "@/content/projects";
import { ContactLinks } from "./contact-links";
import { Wordmark } from "./logo";

export function Footer() {
  return (
    <footer className="gutter pb-6 pt-20">
      <div className="grid gap-12 border-t border-line pt-10 md:grid-cols-12">
        <p className="quiet text-2xl leading-tight md:col-span-5">Crafted with purpose.<br />Built for growth.</p>
        <nav aria-label="Footer" className="flex flex-col items-start md:col-span-2">
          {nav.map((n) => <Link key={n.href} href={n.href} className="navlink">{n.label}</Link>)}
          <Link href="/#start" className="navlink">Start a Project</Link>
        </nav>
        <nav aria-label="Concept projects" className="flex flex-col items-start md:col-span-2">
          {projects.map((p) => <Link key={p.slug} href={`/work/${p.slug}`} className="navlink">{p.name}</Link>)}
        </nav>
        <ContactLinks className="flex flex-col items-start md:col-span-3" />
      </div>
      <Wordmark className="mt-20 w-full md:mt-28" />
      <p className="mt-8 text-sm text-ash">© {new Date().getFullYear()} {site.name}. All work shown is self-initiated concept work.</p>
    </footer>
  );
}
