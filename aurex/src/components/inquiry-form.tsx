"use client";

import { useSearchParams } from "next/navigation";
import { startTransition, Suspense, useActionState, useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { budgets, emptyInquiry, formatInquiry, limits, projectTypes, type Field, type InquiryState } from "@/lib/inquiry";
import { submitInquiry } from "@/lib/submit-inquiry";
import { Arrow } from "./ui";

const initial: InquiryState = { status: "idle", errors: {}, values: emptyInquiry };

/** Lets "Start here" links elsewhere on the page choose the project type. */
function TypeFromUrl({ onType }: { onType: (v: string) => void }) {
  const type = useSearchParams().get("type");
  useEffect(() => {
    if (type && projectTypes.some((t) => t.value === type)) onType(type);
  }, [type, onType]);
  return null;
}

export function InquiryForm() {
  const [state, action, pending] = useActionState(submitInquiry, initial);
  const [type, setType] = useState(state.values.type);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const form = useRef<HTMLFormElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const { errors, values } = state;

  useEffect(() => {
    if (state.status === "idle") return;
    if (state.status === "invalid") form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid] input")?.focus();
    else status.current?.focus();
  }, [state]);

  if (state.status === "sent")
    return (
      <div ref={status} tabIndex={-1} role="status" className="border-t border-gold pt-8 outline-none">
        <p className="display display-2">Thank you, {values.name}.</p>
        <p className="lead mt-5 max-w-[40ch] text-paper/80">Your inquiry has reached the studio. We will reply to {values.contact}.</p>
      </div>
    );

  const err = (f: Field) => errors[f] && <p id={`${f}-err`} className="mt-2 text-sm text-error">{errors[f]}</p>;
  const aria = (f: Field) => ({ "aria-invalid": errors[f] ? true : undefined, "aria-describedby": errors[f] ? `${f}-err` : undefined });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatInquiry(values));
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  };

  const text = (f: "name" | "business" | "contact", label: string, auto: string, optional = false) => (
    <div>
      <label htmlFor={f} className="text-ash">{label}{optional && " (optional)"}</label>
      <input id={f} name={f} className="field" autoComplete={auto} maxLength={limits[f]} required={!optional} defaultValue={values[f]} {...aria(f)} />
      {err(f)}
    </div>
  );

  return (
    <form
      ref={form}
      action={action}
      noValidate
      className="grid gap-10"
      onSubmit={(e) => {
        // Submitting by hand keeps what was typed; React would otherwise reset the fields.
        e.preventDefault();
        if (pending) return;
        const data = new FormData(e.currentTarget);
        setCopied("");
        startTransition(() => action(data));
      }}
    >
      <Suspense><TypeFromUrl onType={setType} /></Suspense>
      <div className="grid gap-10 md:grid-cols-2">
        {text("name", "Your name", "name")}
        {text("business", "Business", "organization", true)}
      </div>
      {text("contact", "Email or phone", "email")}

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
            <label key={b.value} className="choice">
              <input type="radio" name="budget" value={b.value} defaultChecked={values.budget === b.value} />{b.label}
            </label>
          ))}
        </div>
        {err("budget")}
      </fieldset>

      <div>
        <label htmlFor="details" className="text-ash">Project details</label>
        <textarea id="details" name="details" rows={4} className="field resize-y" maxLength={limits.details} required defaultValue={values.details} {...aria("details")} />
        {err("details")}
      </div>

      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div>
        <button type="submit" className="cta" aria-disabled={pending}>{pending ? "Sending" : "Send inquiry"}<Arrow /></button>
        <div ref={status} tabIndex={-1} role="status" className="outline-none">
          {(state.status === "offline" || state.status === "failed" || state.status === "limited") && !pending && (
            <div className="mt-8 max-w-[52ch] border-l-2 border-gold pl-5">
              <p className="font-semibold">Nothing was sent.</p>
              <p className="mt-1 text-paper/80">
                {state.status === "offline" && "Online inquiries are not connected yet. Your answers are still in the form, and you can copy them as a brief."}
                {state.status === "failed" && "We could not deliver your inquiry. Your answers are still in the form. Try again in a moment, or copy them as a brief."}
                {state.status === "limited" && "There have been several attempts from this connection. Wait ten minutes and try again."}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-7">
                <button type="button" className="link" onClick={copy}><span className="t">{copied === "yes" ? "Brief copied" : "Copy my brief"}</span></button>
                {site.contact.email && (
                  <a className="link" href={`mailto:${site.contact.email}?subject=${encodeURIComponent("Project inquiry")}&body=${encodeURIComponent(formatInquiry(values))}`}><span className="t">Send it by email</span></a>
                )}
                {site.contact.whatsapp && (
                  <a className="link" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(formatInquiry(values))}`}><span className="t">Send it on WhatsApp</span></a>
                )}
              </div>
              {copied === "no" && <p className="text-sm text-error">Your browser blocked copying. Select the text in the form instead.</p>}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
