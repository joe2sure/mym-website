import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope, IBM_Plex_Mono } from "next/font/google";
import { StoreProvider } from "@/store/provider";
import { AuthProvider } from "@/modules/auth";
import { VisitTracker } from "@/modules/visits";
import { SITE } from "@/modules/seo";
import { env } from "@/core/config/env";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["opsz", "SOFT", "WONK"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: SITE.title, template: SITE.titleTemplate },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [...SITE.keywords],
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  publisher: SITE.name,
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.socialDescription,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.socialDescription },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  verification: env.googleSiteVerification ? { google: env.googleSiteVerification } : undefined,
};

export const viewport: Viewport = { themeColor: SITE.themeColor, colorScheme: "light" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={SITE.language} className={`${fraunces.variable} ${manrope.variable} ${plexMono.variable}`}>
      <body>
        <StoreProvider>
          <AuthProvider>
            <VisitTracker />
            {children}
          </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
