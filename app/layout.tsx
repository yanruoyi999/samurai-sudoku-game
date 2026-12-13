import type { Metadata } from "next";
import { Suspense } from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { headers } from "next/headers";
import { locales } from "@/i18n";
import { getSiteBaseUrl } from "@/lib/site-url";
import { ClarityConsent } from "@/components/analytics/ClarityConsent";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { GoogleAnalyticsListener } from "@/components/analytics/GoogleAnalyticsListener";
import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";
import "./fraunces.css";
import "./globals.css";

const siteBaseUrl = getSiteBaseUrl();
const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
const bingSiteVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(siteBaseUrl),
  applicationName: "Samurai Sudoku",
  verification:
    googleSiteVerification || bingSiteVerification
      ? {
          ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
          ...(bingSiteVerification
            ? { other: { "msvalidate.01": bingSiteVerification } }
            : {}),
        }
      : undefined,
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192x192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    siteName: "Samurai Sudoku",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Samurai Sudoku online puzzle board",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og-image.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestedLocale = (await headers()).get("x-next-intl-locale");
  const htmlLang = locales.find((locale) => locale === requestedLocale) ?? "en";

  return (
    <html lang={htmlLang} suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/fraunces-v1/normal-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/fraunces-v1/italic-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.google-analytics.com" crossOrigin="anonymous" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#f0eadf" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="武士数独" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
      </head>
      <body className="font-sans">
        {children}
        <GoogleAnalytics />
        <Suspense fallback={null}>
          <GoogleAnalyticsListener />
        </Suspense>
        <ClarityConsent />
        {process.env.CF_RELEASE !== "1" && <VercelAnalytics />}
        {process.env.CF_RELEASE !== "1" && <SpeedInsights />}
      </body>
    </html>
  );
}
