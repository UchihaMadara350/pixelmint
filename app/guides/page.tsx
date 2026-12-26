import type { Metadata } from "next";
import Link from "next/link";
import SmartAd from "@/components/SmartAd";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Photo Editing Guides – Free Tutorials | PixelMint" },
  description:
    "Free photo editing guides: learn layers, blend modes, photo levels and text overlays step by step — then try every technique instantly in the PixelMint editor.",
  alternates: { canonical: `${site.url}/guides` },
  openGraph: {
    title: "Photo Editing Guides – Free Tutorials | PixelMint",
    description:
      "Free photo editing guides: layers, blend modes, levels and text overlays — learn step by step, then try it in the editor.",
    url: `${site.url}/guides`,
  },
};

const articles = [
  {
    href: "/guides/free-online-photo-editor-with-layers",
    title: "Free online photo editor with layers: a complete guide",
    body: "What layers are, how blend modes and opacity work, and a step-by-step workflow for your first layered edit — no Photoshop needed.",
    tag: "Layers",
  },
  {
    href: "/guides/add-text-to-photo-online",
    title: "How to add text to a photo online",
    body: "Captions, watermarks and memes: placing text, styling it with fonts and colors, and exporting a clean result in seconds.",
    tag: "Text",
  },
  {
    href: "/guides/adjust-photo-levels-like-photoshop",
    title: "How to adjust photo levels like Photoshop",
    body: "Shadows, gamma and highlights explained in plain English — rescue dark photos and fix flat contrast without installing anything.",
    tag: "Levels",
  },
];

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: site.url },
    { "@type": "ListItem", position: 2, name: "Guides", item: `${site.url}/guides` },
  ],
};

export default function GuidesIndexPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden className="mx-2">/</span>
        <span aria-current="page" className="text-slate-700">Guides</span>
      </nav>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Free Photo Editing Guides
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">
        Short, practical tutorials that teach you real editing techniques —
        layers, text and levels — and let you try each one instantly in the{" "}
        <Link href="/editor" className="font-medium text-violet-700 hover:underline">
          free PixelMint editor
        </Link>
        .
      </p>

      <div className="mt-10 space-y-5">
        {articles.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="block rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-violet-300 hover:shadow-md sm:p-8"
          >
            <span className="inline-block rounded-full bg-violet-100 px-3 py-1 text-xs font-bold uppercase tracking-widest text-violet-700">
              {a.tag}
            </span>
            <h2 className="mt-3 text-xl font-bold text-slate-900">{a.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{a.body}</p>
            <span className="mt-4 inline-block text-sm font-semibold text-violet-700">
              Read the guide →
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-10">
        <SmartAd slot="pixelmint-guides" />
      </div>

      <div className="mt-10 rounded-2xl bg-violet-50 p-8 text-center">
        <h2 className="text-xl font-extrabold text-slate-900">
          Learn by doing
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Every technique in these guides works in the free editor — no signup.
        </p>
        <Link
          href="/editor"
          className="mt-5 inline-block rounded-2xl bg-violet-600 px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
        >
          Open the editor
        </Link>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </div>
  );
}
