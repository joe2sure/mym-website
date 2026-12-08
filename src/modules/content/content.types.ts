/** Mirrors the server's public content groups (`content.types.ts`, `content.service.ts#toPublicItem`).
 *  `illustrative: true` marks demo/placeholder items the server was told are not real. */
type Item = { id: string; illustrative?: true };

export type Feature = Item & {
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  mock: "swipe" | "chat" | "compatibility" | "verify";
  imageUrl?: string;
};
export type Step = Item & { index: string; title: string; description: string };
export type Metric = Item & { label: string; value: string; detail: string };
export type Testimonial = Item & { quote: string; name: string; role: string; imageUrl?: string };
export type MarketStat = Item & { label: string; value: string; caption: string };
export type RevenueStream = Item & { name: string; description: string; share: number };
export type LiveEvent = Item & { city: string; country: string; kind: "match" | "message" | "date"; a: string; b: string; minutesAgo: number };

export type PublicContent = {
  features: Feature[];
  steps: Step[];
  metrics: Metric[];
  testimonials: Testimonial[];
  marketStats: MarketStat[];
  revenueStreams: RevenueStream[];
  liveEvents: LiveEvent[];
  meta: { containsIllustrative: boolean };
};
