import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { MotionRoot } from "@/components/motion-root";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="fixed left-4 top-4 z-50 -translate-y-24 bg-gold px-5 py-3 font-semibold text-ink focus:translate-y-0">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
      <MotionRoot />
    </>
  );
}
