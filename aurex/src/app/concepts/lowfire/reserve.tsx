"use client";

import { useState } from "react";

const groups = { Guests: ["2", "3", "4", "5", "6"], Day: ["Wed", "Thu", "Fri", "Sat", "Sun"], Time: ["18:00", "19:15", "20:30", "21:45"] } as const;
type G = keyof typeof groups;

export function Reserve() {
  const [pick, setPick] = useState<Record<G, string>>({ Guests: "2", Day: "Fri", Time: "19:15" });
  const [asked, setAsked] = useState(false);
  return (
    <form className="flex flex-col justify-center gap-7 px-5 py-14 md:px-12" onSubmit={(e) => { e.preventDefault(); setAsked(true); }}>
      <h2 className="text-[clamp(2.75rem,5.4vw,6rem)] font-extrabold leading-[0.9] tracking-[-0.055em]">Save me a seat</h2>
      {(Object.keys(groups) as G[]).map((g) => (
        <fieldset key={g}>
          <legend className="mb-2.5 text-lg">{g}</legend>
          <div className="flex flex-wrap gap-2">
            {groups[g].map((o) => (
              <label key={o} className="relative flex h-12 min-w-12 items-center justify-center border-2 border-[#F9EEE3]/45 px-3.5 text-lg font-bold transition-colors duration-200 hover:border-[#F9EEE3] has-checked:border-[#F9EEE3] has-checked:bg-[#F9EEE3] has-checked:text-[#7A1C06] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#F9EEE3]">
                <input type="radio" name={g} value={o} checked={pick[g] === o} onChange={() => { setPick({ ...pick, [g]: o }); setAsked(false); }} className="absolute inset-0 cursor-pointer opacity-0" />{o}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <button className="h-16 cursor-pointer bg-[#F9EEE3] px-7 text-left text-xl font-extrabold text-[#7A1C06] transition-colors duration-300 hover:bg-[#F0B48D] focus-visible:outline-[#F9EEE3]">Table for {pick.Guests}, {pick.Day} at {pick.Time}</button>
      <p role="status" className="min-h-7">{asked && "This is a concept, so no table was booked."}</p>
    </form>
  );
}
