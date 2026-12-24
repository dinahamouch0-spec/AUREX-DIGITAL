import type { Metadata } from "next";
import { Mark } from "@/components/logo";
import { Cta } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="gutter flex min-h-svh flex-col justify-between py-10">
      <Mark className="h-8 self-start text-gold" />
      <div>
        <h1 className="display display-1 max-w-[12ch]">Nothing has been built here.</h1>
        <p className="lead mb-10 mt-6 text-ash">The page you asked for does not exist, or has moved.</p>
        <Cta href="/">Back to AUREX</Cta>
      </div>
    </main>
  );
}
