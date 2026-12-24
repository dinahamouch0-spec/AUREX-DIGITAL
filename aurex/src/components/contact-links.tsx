import { site } from "@/config/site";

/** Renders only what has been configured. No placeholders reach the page. */
export function ContactLinks({ className }: { className?: string }) {
  const { email, whatsapp, instagram } = site.contact;
  if (!email && !whatsapp && !instagram) return null;
  return (
    <address className={`not-italic ${className ?? ""}`}>
      {email && <a className="navlink" href={`mailto:${email}`}>{email}</a>}
      {whatsapp && <a className="navlink" href={`https://wa.me/${whatsapp}`} rel="noopener noreferrer" target="_blank">WhatsApp</a>}
      {instagram && <a className="navlink" href={instagram} rel="noopener noreferrer" target="_blank">Instagram</a>}
    </address>
  );
}
