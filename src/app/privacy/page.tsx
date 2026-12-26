import type { Metadata } from "next";
import { LegalPage, PRIVACY_SECTIONS } from "@/modules/legal";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="26 December 2026"
      intro="This policy explains what Meet Your Match collects through its mobile app and website, why, and the choices you have."
      sections={PRIVACY_SECTIONS}
    />
  );
}
