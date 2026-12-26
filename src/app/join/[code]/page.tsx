import type { Metadata } from "next";
import { env } from "@/core/config/env";
import { JoinInvite, cleanReferralCode } from "@/modules/app-links";

export const metadata: Metadata = { title: "You're invited", robots: { index: false, follow: false } };

export default async function JoinCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinInvite code={cleanReferralCode(code)} androidUrl={env.app.storeUrlAndroid} iosUrl={env.app.storeUrlIos} />;
}
