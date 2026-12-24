"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { site } from "@/config/site";
import { budgets, formatInquiry, limits, parseInquiry, projectTypes, whatsappLink, type Errors, type Field, type Inquiry } from "@/lib/inquiry";
import { Arrow } from "./ui";

/** Lets "Start here" links elsewhere on the page choose the project type. */
function TypeFromUrl({ onType }: { onType: (v: string) => void }) {
  const type = useSearchParams().get("type");
  useEffect(() => {
    if (type && projectTypes.some((t) => t.value === type)) onType(type);
  }, [type, onType]);
  return null;
}

/** Checks the answers, then hands them to WhatsApp. Nothing is stored or sent by the site itself. */
export function InquiryForm() {
  const [type, setType] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [ready, setReady] = useState<Inquiry | null>(null);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (Object.keys(errors).length) form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid] input")?.focus();
  }, [errors]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const { values, errors } = parseInquiry((k) => data.get(k));
    setErrors(errors);
    setCopied("");
    if (Object.keys(errors).length) return setReady(null);
    setReady(values);
    window.open(whatsappLink(site.contact.whatsapp, values), "_blank", "noopener,noreferrer");
  };

  const copy = async (v: Inquiry) => {
    try {
      await navigator.clipboard.writeText(formatInquiry(v));
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  };

  const err = (f: Field) => errors[f] && <p id={`${f}-err`} className="mt-2 text-sm text-error">{errors[f]}</p>;
  const aria = (f: Field) => ({ "aria-invalid": errors[f] ? true : undefined, "aria-describedby": errors[f] ? `${f}-err` : undefined });

  return (
    <form ref={form} noValidate className="grid gap-10" onSubmit={submit}>
      <Suspense><TypeFromUrl onType={setType} /></Suspense>
      <noscript>
        <p>This form needs JavaScript. You can also <a className="underline" href={`https://wa.me/${site.contact.whatsapp}`}>write to us on WhatsApp</a>.</p>
      </noscript>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <label htmlFor="name" className="text-ash">Your name</label>
          <input id="name" name="name" className="field" autoComplete="name" maxLength={limits.name} required {...aria("name")} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="business" className="text-ash">Business (optional)</label>
          <input id="business" name="business" className="field" autoComplete="organization" maxLength={limits.business} {...aria("business")} />
          {err("business")}
        </div>
      </div>

      <fieldset data-invalid={errors.type ? "" : undefined} aria-describedby={errors.type ? "type-err" : undefined}>
        <legend className="mb-4 text-ash">Project type</legend>
        <div className="flex flex-wrap gap-2.5">
          {projectTypes.map((t) => (
            <label key={t.value} className="choice">
              <input type="radio" name="type" value={t.value} checked={type === t.value} onChange={() => setType(t.value)} />{t.label}
            </label>
          ))}
        </div>
        {err("type")}
      </fieldset>

      <fieldset data-invalid={errors.budget ? "" : undefined} aria-describedby={errors.budget ? "budget-err" : undefined}>
        <legend className="mb-4 text-ash">Budget</legend>
        <div className="flex flex-wrap gap-2.5">
          {budgets.map((b) => (
            <label key={b.value} className="choice"><input type="radio" name="budget" value={b.value} />{b.label}</label>
          ))}
        </div>
        {err("budget")}
      </fieldset>

      <div>
        <label htmlFor="details" className="text-ash">Project details</label>
        <textarea id="details" name="details" rows={4} className="field resize-y" maxLength={limits.details} required {...aria("details")} />
        {err("details")}
      </div>

      <div>
        <button type="submit" className="cta">Continue on WhatsApp<Arrow /></button>
        <p className="mt-4 text-sm text-ash">Opens a chat with your answers written out. You press send.</p>
        <div role="status">
          {ready && (
            <div className="mt-8 max-w-[52ch] border-l-2 border-gold pl-5">
              <p className="font-semibold">One step left, {ready.name}.</p>
              <p className="mt-1 text-paper/80">Your message is waiting in WhatsApp. Press send there and it reaches us.</p>
              <div className="mt-2 flex flex-wrap gap-x-7">
                <a className="link" target="_blank" rel="noopener noreferrer" href={whatsappLink(site.contact.whatsapp, ready)}><span className="t">Open WhatsApp again</span></a>
                <button type="button" className="link" onClick={() => copy(ready)}><span className="t">{copied === "yes" ? "Message copied" : "Copy the message"}</span></button>
              </div>
              {copied === "no" && <p className="text-sm text-error">Your browser blocked copying. Select the text in the form instead.</p>}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
