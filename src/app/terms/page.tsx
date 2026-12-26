import type { Metadata } from "next";
import { LegalPage, TERMS_SECTIONS } from "@/modules/legal";

export const metadata: Metadata = { title: "Terms of Service", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="26 December 2026"
      intro="These terms apply when you use Meet Your Match. By creating an account you agree to them."
      sections={TERMS_SECTIONS}
    />
  );
}
