import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";

export const Arrow = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 22 12" width="22" height="12" className={`arrow ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M0 6h20M15 1l5.2 5L15 11" />
  </svg>
);

type A = { href: string; children: ReactNode; className?: string } & Omit<ComponentProps<typeof Link>, "href">;

export const Cta = ({ children, className = "", ...p }: A) => (
  <Link className={`cta ${className}`} {...p}>{children}<Arrow /></Link>
);

export const TextLink = ({ children, className = "", ...p }: A) => (
  <Link className={`link ${className}`} {...p}><span className="t">{children}</span><Arrow /></Link>
);

/** Splits text into masked words. Spaces stay real, so it reads and copies normally. */
export function Words({ children, from = 0 }: { children: string; from?: number }) {
  const words = children.split(" ");
  return words.map((w, i) => (
    <span key={i}>
      <span className="w"><span style={{ "--n": from + i } as CSSProperties}>{w}</span></span>
      {i < words.length - 1 ? " " : ""}
    </span>
  ));
}

export const at = (i: number) => ({ "--i": i }) as CSSProperties;
