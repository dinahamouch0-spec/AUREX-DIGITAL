import type { Metadata } from "next";
import { MotionRoot } from "@/components/motion-root";

// Fictional brands stay out of search results.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function ConceptLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<MotionRoot /></>;
}
