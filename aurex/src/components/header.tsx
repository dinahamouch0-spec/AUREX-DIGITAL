"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nav } from "@/config/site";
import { Mark, Wordmark } from "./logo";
import { at, Cta } from "./ui";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    // The menu must not stay open over the desktop layout after a resize.
    const wide = window.matchMedia("(min-width: 768px)");
    const shut = () => wide.matches && menu.current?.close();
    wide.addEventListener("change", shut);
    return () => {
      window.removeEventListener("scroll", on);
      wide.removeEventListener("change", shut);
    };
  }, []);

  const close = () => menu.current?.close();

  return (
    <header data-scrolled={scrolled} className="fixed inset-x-0 top-0 z-40 px-[calc(var(--gutter)-1rem)] pt-3">
      <div className="bar flex items-center justify-between px-4 py-2.5">
        <Link href="/" aria-label="AUREX, home" className="flex min-h-11 items-center gap-3.5">
          <Mark className="h-6 text-gold" />
          <Wordmark className="h-[0.8rem]" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-9 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="navlink">{n.label}</Link>
          ))}
          <Link href="/#start" className="navlink font-semibold text-gold">Start a Project</Link>
        </nav>
        <button type="button" className="-mr-2 flex min-h-11 items-center gap-3 px-2 md:hidden" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
          Menu
          <svg viewBox="0 0 22 10" width="22" height="10" aria-hidden="true" stroke="#D4AF37" strokeWidth="1.5"><path d="M0 1h22M6 9h16" /></svg>
        </button>
      </div>

      <dialog ref={menu} className="menu" aria-label="Menu">
        <div className="flex min-h-full flex-col gutter pb-8 pt-3">
          <div className="flex items-center justify-between py-2.5">
            <Mark className="h-6 text-gold" />
            <button type="button" className="-mr-2 flex min-h-11 items-center gap-3 px-2" onClick={close}>
              Close
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" stroke="#D4AF37" strokeWidth="1.5"><path d="M1 1l14 14M15 1L1 15" /></svg>
            </button>
          </div>
          <nav aria-label="Mobile" className="my-auto flex flex-col py-8">
            {nav.map((n, i) => (
              <Link key={n.href} href={n.href} onClick={close} style={at(i)} className="item display border-b border-line py-5 text-[2.5rem]">{n.label}</Link>
            ))}
          </nav>
          <div className="item" style={at(3)}><Cta href="/#start" onClick={close}>Start a Project</Cta></div>
        </div>
      </dialog>
    </header>
  );
}
