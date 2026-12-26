import type { Metadata } from "next";
import { env } from "@/core/config/env";
import { JoinInvite, cleanReferralCode } from "@/modules/app-links";

export const metadata: Metadata = { title: "You're invited", robots: { index: false, follow: false } };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const { ref } = await searchParams;
  return <JoinInvite code={cleanReferralCode(ref)} androidUrl={env.app.storeUrlAndroid} iosUrl={env.app.storeUrlIos} />;
}
