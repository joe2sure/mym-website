import type { Metadata } from "next";
import { AppPage } from "@/modules/app-links";

export const metadata: Metadata = { title: "Back to the app", robots: { index: false, follow: false } };

/** Paystack returns here. The app normally closes checkout before this loads. It must not claim the payment worked. */
export default function PaymentCallbackPage() {
  return (
    <AppPage title="Checkout finished">
      <p>Return to the Meet Your Match app. It checks the payment and shows you the result there.</p>
    </AppPage>
  );
}
