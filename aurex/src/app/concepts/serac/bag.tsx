"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const Bag = createContext<{ count: number; add: () => void }>({ count: 0, add: () => {} });

export function BagProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);
  return <Bag.Provider value={{ count, add: () => setCount((c) => c + 1) }}>{children}</Bag.Provider>;
}

export function BagButton() {
  const { count } = useContext(Bag);
  return <p className="py-2 text-[0.95rem]" role="status">Your bag ({count})</p>;
}

export function Buy({ id, name, price, options, label }: { id: string; name: string; price: string; options: string[]; label: string }) {
  const { add } = useContext(Bag);
  const [size, setSize] = useState("");
  const [note, setNote] = useState("");
  return (
    <form
      className="mt-10"
      onSubmit={(e) => {
        e.preventDefault();
        if (!size) return setNote("Choose a size first.");
        add();
        setNote(`${name}, ${size}, is in your demo bag.`);
      }}
    >
      <fieldset>
        <legend className="mb-3">{label}</legend>
        <div className="flex flex-wrap gap-px">
          {options.map((o) => (
            <label key={o} className="relative flex h-12 min-w-14 cursor-pointer items-center justify-center border border-[#0E1112]/40 px-4 transition-colors duration-200 hover:border-[#0E1112] has-checked:bg-[#0E1112] has-checked:text-[#F2EFE8] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0E1112]">
              <input type="radio" name={`size-${id}`} value={o} checked={size === o} onChange={() => { setSize(o); setNote(""); }} className="absolute inset-0 cursor-pointer opacity-0" />{o}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="mt-5 flex h-16 w-full cursor-pointer items-center justify-between bg-[#0E1112] px-6 text-lg text-[#F2EFE8] transition-colors duration-300 hover:bg-[#2b3336] focus-visible:outline-[#0E1112]">
        <span>Add to bag</span><span>{price}</span>
      </button>
      <p role="status" className="mt-3 min-h-6">{note}</p>
    </form>
  );
}
