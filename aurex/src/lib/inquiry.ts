export const projectTypes = [
  { value: "landing", label: "Landing page" },
  { value: "business", label: "Business website" },
  { value: "ecommerce", label: "E-commerce" },
  { value: "maintenance", label: "Maintenance" },
  { value: "other", label: "Something else" },
] as const;

export const budgets = [
  { value: "under-250", label: "Under $250" },
  { value: "250-500", label: "$250 to $500" },
  { value: "500-1000", label: "$500 to $1,000" },
  { value: "over-1000", label: "Over $1,000" },
  { value: "unsure", label: "Not sure yet" },
] as const;

export const limits = { name: 80, business: 120, contact: 160, details: 3000 } as const;

export type Field = "name" | "business" | "contact" | "type" | "budget" | "details";
export type Inquiry = Record<Field, string>;
export type Errors = Partial<Record<Field, string>>;

export type InquiryState = {
  /** `offline` means no delivery channel is configured. It is never shown as success. */
  status: "idle" | "invalid" | "offline" | "failed" | "limited" | "sent";
  errors: Errors;
  values: Inquiry;
};

export const emptyInquiry: Inquiry = { name: "", business: "", contact: "", type: "", budget: "", details: "" };

const oneOf = (list: readonly { value: string }[], v: string) => list.some((o) => o.value === v);

// Control characters are stripped so nothing typed here can forge headers or
// break formatting in whichever inbox receives it. Newlines survive in details.
const line = (v: unknown) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim() : "";
const block = (v: unknown) =>
  typeof v === "string"
    ? v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim()
    : "";

export function parseInquiry(get: (k: Field) => unknown): { values: Inquiry; errors: Errors } {
  const values: Inquiry = {
    name: line(get("name")),
    business: line(get("business")),
    contact: line(get("contact")),
    type: line(get("type")),
    budget: line(get("budget")),
    details: block(get("details")),
  };
  const errors: Errors = {};

  if (!values.name) errors.name = "Enter your name.";
  if (!values.contact) errors.contact = "Enter an email or phone number so we can reply.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.contact) && !/^\+?[\d\s().-]{7,24}$/.test(values.contact))
    errors.contact = "That does not look like an email or phone number.";
  if (!oneOf(projectTypes, values.type)) errors.type = "Choose a project type.";
  if (!oneOf(budgets, values.budget)) errors.budget = "Choose a budget range.";
  if (values.details.length < 10) errors.details = "Tell us a little more, at least a sentence.";

  for (const k of Object.keys(limits) as (keyof typeof limits)[])
    if (values[k].length > limits[k]) errors[k] = `Keep this under ${limits[k]} characters.`;

  return { values, errors };
}

const labelOf = (list: readonly { value: string; label: string }[], v: string) =>
  list.find((o) => o.value === v)?.label ?? v;

export function formatInquiry(v: Inquiry) {
  const head = [
    `Name: ${v.name}`,
    v.business && `Business: ${v.business}`,
    `Reply to: ${v.contact}`,
    `Project: ${labelOf(projectTypes, v.type)}`,
    `Budget: ${labelOf(budgets, v.budget)}`,
  ].filter(Boolean);
  return `${head.join("\n")}\n\n${v.details}`;
}
