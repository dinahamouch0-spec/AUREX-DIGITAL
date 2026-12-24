import type { Metadata } from "next";
import { About } from "@/components/about";
import { Approach } from "@/components/approach";
import { Hero } from "@/components/hero";
import { Intro } from "@/components/intro";
import { Pricing } from "@/components/pricing";
import { Services } from "@/components/services";
import { Start } from "@/components/start";
import { Work } from "@/components/work";
import { site } from "@/config/site";
import { pricing } from "@/content/offer";

export const metadata: Metadata = site.url ? { alternates: { canonical: "/" } } : {};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: site.name,
  slogan: site.tagline,
  description: site.description,
  ...(site.url && { url: site.url }),
  ...(site.contact.email && { email: site.contact.email }),
  ...(site.contact.instagram && { sameAs: [site.contact.instagram] }),
  makesOffer: [...pricing.builds, pricing.care].map((p) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name: p.name },
    priceSpecification: { "@type": "PriceSpecification", minPrice: p.price, priceCurrency: "USD" },
  })),
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Intro />
      <Hero />
      <Work />
      <Services />
      <Approach />
      <Pricing />
      <About />
      <Start />
    </>
  );
}
