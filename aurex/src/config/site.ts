const clean = (v: string | undefined) => v?.trim() || null;

export const site = {
  name: "AUREX",
  tagline: "Crafted with purpose. Built for growth.",
  description:
    "AUREX is an independent digital studio creating refined websites, e-commerce and landing pages that turn ambition into impact.",
  /** Null until a real domain is configured, so no wrong canonical is ever published. */
  url: clean(process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/+$/, "") ?? null,
  contact: {
    email: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
    /** Inquiries open a chat with this number. International format, digits only. */
    whatsapp: (clean(process.env.NEXT_PUBLIC_WHATSAPP) ?? "96176906738").replace(/\D/g, ""),
    instagram: clean(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
  },
};

export const nav = [
  { label: "Work", href: "/#work" },
  { label: "Services", href: "/#services" },
  { label: "About", href: "/#about" },
] as const;
