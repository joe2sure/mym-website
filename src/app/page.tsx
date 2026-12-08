import type { Metadata } from "next";
import { JsonLd } from "@/modules/seo";
import { Nav, Hero, FuseProgress, LiveTicker, Problem, Features, HowItWorks, Safety, Metrics, Market, Pricing, CTA, Footer, ContentStatus } from "@/modules/landing";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main className="relative">
      <JsonLd />
      <Nav />
      <ContentStatus />
      <FuseProgress />
      <Hero />
      <LiveTicker />
      <Problem />
      <Features />
      <HowItWorks />
      <Safety />
      <Metrics />
      <Market />
      <Pricing />
      <CTA />
      <Footer />
    </main>
  );
}
