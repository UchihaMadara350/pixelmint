import type { Metadata } from "next";
import Link from "next/link";
import SponsoredSection from "@/components/SponsoredSection";
import { TOOLS } from "@/lib/tools/registry";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Free Online Image Tools — EXIF, Favicon, Meme Maker & More",
  description:
    "Free image tools that run in your browser: EXIF viewer & metadata remover, color palette extractor, favicon generator, image to PDF, SVG to PNG, blur/pixelate, meme maker and avatar cropper. No signup, no uploads.",
  alternates: { canonical: `${site.url}/tools` },
  openGraph: {
    title: "Free Online Image Tools | PixelMint",
    description:
      "EXIF viewer, palette extractor, favicon generator, image to PDF, SVG to PNG, blur, meme maker and avatar cropper — free, private, in your browser.",
    url: `${site.url}/tools`,
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: site.url },
    { "@type": "ListItem", position: 2, name: "Tools", item: `${site.url}/tools` },
  ],
};

const itemListJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: TOOLS.map((t, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: t.title,
    url: `${site.url}/tools/${t.slug}`,
  })),
};

export default function ToolsIndexPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden className="mx-2">/</span>
        <span aria-current="page" className="text-slate-700">Tools</span>
      </nav>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Free Online Image Tools
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">
        Quick single-purpose tools alongside the full{" "}
        <Link href="/editor" className="font-semibold text-violet-700 hover:underline">
          layered photo editor
        </Link>
        . Every tool runs entirely in your browser — your files are never uploaded,
        and there is no signup or watermark.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/editor"
          className="rounded-2xl border-2 border-violet-300 bg-violet-50 p-6 shadow-sm transition hover:shadow-md"
        >
          <h2 className="text-base font-bold text-slate-900">Photo Editor with Layers</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            The full Photoshop-style editor: layers, blend modes, levels, curves,
            clone stamp, filters and text.
          </p>
          <span className="mt-4 inline-block text-sm font-semibold text-violet-700">
            Open the editor →
          </span>
        </Link>
        {TOOLS.map((t) => (
          <Link
            key={t.slug}
            href={`/tools/${t.slug}`}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-violet-300 hover:shadow-md"
          >
            <h2 className="text-base font-bold text-slate-900">{t.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.short}</p>
            <span className="mt-4 inline-block text-sm font-semibold text-violet-700">
              Use the tool →
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-10">
        <SponsoredSection slot="pixelmint-tools-index" className="!px-0" />
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
    </div>
  );
}
