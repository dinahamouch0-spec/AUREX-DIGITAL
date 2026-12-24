"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { MARK_INNER, MARK_OUTER } from "./logo";

/* Letters from the official wordmark, split so each one can arrive on its own. */
const LETTERS = [
  "M168 59H196L301 255H268L182 94L84 255H50Z",
  "M478 59H506V165C506 207 535 228 580 228H597C642 228 671 207 671 165V59H699V165C699 222 655 255 597 255H580C522 255 478 222 478 165Z",
  "M892 59H1045C1090 59 1117 85 1117 124C1117 163 1090 189 1045 189H1042L1123 255H1083L973 164H1045C1074 164 1089 148 1089 124C1089 100 1074 86 1045 86H892ZM892 145L912 131L952 169H919V255H892Z",
  "M1311 59H1528V86H1311ZM1311 144H1528V169H1311ZM1311 228H1528V255H1311Z",
  "M1697 59H1737L1812 133V181L1738 255H1697L1791 157ZM1936 59H1898L1827 131L1842 152Z",
];
const X_LEG = "M1827 133L1842 152L1936 255H1895L1827 187Z";
const n = (i: number) => ({ "--n": i }) as CSSProperties;

// Runs before first paint: one showing per visit, never on a reload.
const GATE = `try{if(sessionStorage.getItem("aurex-intro"))document.documentElement.dataset.intro="off";else sessionStorage.setItem("aurex-intro","1")}catch(e){}`;

/**
 * The opening. It plays entirely in CSS, so it never waits for JavaScript and
 * always ends. Script only adds "once per visit" and "any input skips it".
 */
export function Intro() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    const stop = () => events.forEach((e) => window.removeEventListener(e, skip));
    const skip = () => {
      if (!root.dataset.intro) root.dataset.intro = "off";
      stop();
    };
    const done = (e: AnimationEvent) => {
      if (e.animationName !== "intro-end") return;
      if (!root.dataset.intro) root.dataset.intro = "done";
      stop();
    };
    const el = ref.current;
    events.forEach((e) => window.addEventListener(e, skip, { passive: true }));
    el?.addEventListener("animationend", done);
    return () => {
      stop();
      el?.removeEventListener("animationend", done);
      // Coming back to the home page later should go straight to the hero.
      if (root.dataset.intro === "done") root.dataset.intro = "off";
    };
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: GATE }} />
      <div ref={ref} className="intro" aria-hidden="true">
        {/* Four sheets open one after another, so the gap between them is the monogram itself, flying past. */}
        <i style={n(3)} /><i style={n(2)} /><i style={n(1)} />
        <div className="intro-front" style={n(0)}>
          <svg viewBox="60 150 520 300" className="intro-lockup">
            <defs>
              <linearGradient id="i-metal" x1="0" y1="0" x2=".25" y2="1"><stop stopColor="#F7DC8B" /><stop offset=".45" stopColor="#D4AF37" /><stop offset="1" stopColor="#A67C22" /></linearGradient>
              <linearGradient id="i-sheen"><stop stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
              <clipPath id="i-mark"><path d={MARK_OUTER + MARK_INNER} /></clipPath>
            </defs>
            <g transform="translate(224 166.4)">
              <path className="intro-fill" d={MARK_OUTER + MARK_INNER} fill="url(#i-metal)" />
              <g clipPath="url(#i-mark)"><path className="intro-sheen" d="M-70 160L10 -10H60L-20 160Z" fill="url(#i-sheen)" /></g>
              <path className="intro-line" pathLength={1} d={MARK_OUTER} />
              <path className="intro-line" pathLength={1} d={MARK_INNER} style={n(1)} />
            </g>
            <g transform="translate(70 335) scale(.25)" fill="#F5F5F5">
              {LETTERS.map((d, i) => <path key={d} className="intro-letter" style={n(i)} d={d} />)}
              <path className="intro-letter" style={n(5)} d={X_LEG} fill="#D4AF37" />
            </g>
            <path className="intro-rule" d="M74 435h46" /><path className="intro-rule" d="M533 435h33" style={{ transformOrigin: "533px 435px" }} />
            <text className="intro-tag" x="132" y="439.6" textLength="391" fontSize="12.6">CRAFTED WITH PURPOSE. BUILT FOR GROWTH.</text>
          </svg>
        </div>
      </div>
    </>
  );
}
