import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { site } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Free Online Photo Editor with Layers – PixelMint",
    template: `%s | ${site.name}`,
  },
  description:
    "PixelMint is a free online photo editor with layers, blend modes, levels, filters and text tools. Edit photos in your browser — no signup, no uploads, photos never leave your device.",
  keywords: [
    "free online photo editor",
    "photo editor with layers online",
    "edit photos online free",
    "online photo editor no signup",
    "add text to photo online",
    "photo filters online",
    "crop image online",
    "resize image online",
    "adjust photo brightness online",
  ],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.name,
    title: "Free Online Photo Editor with Layers – PixelMint",
    description:
      "Edit photos free in your browser: layers, blend modes, levels, filters and text tools. No signup, no uploads — your photos never leave your device.",
    images: [
      {
        url: `${site.url}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "PixelMint — Free Online Photo Editor with Layers",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Online Photo Editor with Layers – PixelMint",
    description:
      "Edit photos free in your browser: layers, blend modes, levels, filters and text tools. No signup, no uploads.",
    images: [`${site.url}/og-image.png`],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.url,
  logo: `${site.url}/og-image.png`,
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: site.url,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const GSC_VERIFICATION = process.env.NEXT_PUBLIC_GSC_VERIFICATION;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {GSC_VERIFICATION && (
          <meta name="google-site-verification" content={GSC_VERIFICATION} />
        )}
        {ADSENSE_CLIENT && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="flex min-h-full flex-col bg-white font-sans text-slate-900">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </body>
    </html>
  );
}
