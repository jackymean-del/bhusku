import type { Metadata } from "next";
import { Plus_Jakarta_Sans, DM_Mono } from "next/font/google";
import "./globals.css";
import { SITE_URL, BRAND, CLERK_PUBLISHABLE_KEY, SEO_DESCRIPTION } from "@/lib/site";
import { AccountProvider } from "@/components/account/AccountProvider";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: BRAND.seoTitle,
    template: "%s · bhusku",
  },
  description: SEO_DESCRIPTION,
  // Google ignores this tag; Bing and others still read it.
  keywords: [
    "bhusku", "schedU", "formU", "revU", "execU", "software for institutions",
    "school software", "college software", "school management software",
    "timetable generator", "online form builder", "report card software", "daily work planner",
  ],
  openGraph: {
    type: "website",
    siteName: "bhusku",
    title: BRAND.seoTitle,
    description: SEO_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

// The sign-in host named by the live key (pk_live_ + base64 of "host$"). Its
// scripts start downloading with the page, not after the site's own code.
const CLERK_HOST = CLERK_PUBLISHABLE_KEY.startsWith("pk_live_")
  ? Buffer.from(CLERK_PUBLISHABLE_KEY.slice(8), "base64").toString().replace(/\$$/, "")
  : "";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${dmMono.variable}`}>
      {CLERK_HOST && (
        <head>
          <link rel="preconnect" href={`https://${CLERK_HOST}`} crossOrigin="" />
          <link rel="preload" as="script" href={`https://${CLERK_HOST}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`} crossOrigin="anonymous" />
          <link rel="preload" as="script" href={`https://${CLERK_HOST}/npm/@clerk/ui@1/dist/ui.browser.js`} crossOrigin="anonymous" />
        </head>
      )}
      <body className="min-h-full">
        <AccountProvider>{children}</AccountProvider>
      </body>
    </html>
  );
}
