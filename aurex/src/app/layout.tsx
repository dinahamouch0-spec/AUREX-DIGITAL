import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/config/site";
import "./globals.css";

const aurex = localFont({
  src: "../fonts/aurex-sans.woff2",
  variable: "--font-aurex",
  weight: "400 600",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url ?? "http://localhost:3000"),
  title: { default: "AUREX. Crafted with purpose. Built for growth.", template: "%s | AUREX" },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, locale: "en" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#080808", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={aurex.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
