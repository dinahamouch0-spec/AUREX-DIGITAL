"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** One observer drives every [data-reveal] on the page. */
export function MotionRoot() {
  const path = usePathname();
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Anything already scrolled past counts as seen.
          if (e.isIntersecting || e.boundingClientRect.top < 0) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    document.querySelectorAll("[data-reveal]:not([data-in])").forEach((el) => io.observe(el));
    document.documentElement.setAttribute("data-motion", "");
    return () => io.disconnect();
  }, [path]);
  return null;
}
