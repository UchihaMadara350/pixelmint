import type { Metadata } from "next";
import Link from "next/link";
import SmartAd from "@/components/SmartAd";
import { site } from "@/lib/site";

const slug = "add-text-to-photo-online";

export const metadata: Metadata = {
  title: { absolute: "How to Add Text to a Photo Online – Free | PixelMint" },
  description:
    "Learn how to add text to a photo online free: captions, watermarks and memes. Place, style and export text on any picture in seconds with PixelMint.",
  alternates: { canonical: `${site.url}/guides/${slug}` },
  openGraph: {
    title: "How to Add Text to a Photo Online – Free | PixelMint",
    description:
      "Captions, watermarks and memes: placing text, styling it with fonts and colors, and exporting a clean result in seconds.",
    url: `${site.url}/guides/${slug}`,
  },
};

const faqs = [
  {
    q: "Will the text have a watermark?",
    a: "No. Text you add in PixelMint exports cleanly — there are no watermarks on your downloads, ever.",
  },
  {
    q: "Can I move the text after placing it?",
    a: "Yes. Text lives on its own layer, so select the Move tool and drag it anywhere. You can also restyle or delete it without touching the photo underneath.",
  },
  {
    q: "What fonts are available?",
    a: "PixelMint offers sans, serif, mono and handwriting-style fonts with adjustable size and any color you pick.",
  },
];

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "How to add text to a photo online",
  description:
    "Captions, watermarks and memes: placing text, styling it with fonts and colors, and exporting a clean result in seconds.",
  author: { "@type": "Organization", name: site.name, url: site.url },
  publisher: { "@type": "Organization", name: site.name, url: site.url },
  mainEntityOfPage: `${site.url}/guides/${slug}`,
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: site.url },
    { "@type": "ListItem", position: 2, name: "Guides", item: `${site.url}/guides` },
    { "@type": "ListItem", position: 3, name: "Add Text to Photo Guide", item: `${site.url}/guides/${slug}` },
  ],
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function AddTextGuidePage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden className="mx-2">/</span>
        <Link href="/guides" className="hover:underline">Guides</Link>
        <span aria-hidden className="mx-2">/</span>
        <span aria-current="page" className="text-slate-700">Add text guide</span>
      </nav>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        How to add text to a photo online
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        A caption can turn a plain photo into a meme, a watermark can protect
        your work, and a title can turn a snapshot into a thumbnail. Adding
        text to a photo online takes seconds — if you know the few tricks that
        separate clean, readable text from an ugly smear. Here&apos;s the full
        method using the{" "}
        <Link href="/editor" className="font-medium text-violet-700 hover:underline">
          free PixelMint editor
        </Link>
        .
      </p>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Step-by-step: text on a photo in 60 seconds
      </h2>
      <ol className="mt-4 list-decimal space-y-3 pl-6 leading-relaxed text-slate-600">
        <li>
          <strong className="font-semibold text-slate-800">Open your photo.</strong>{" "}
          Go to the{" "}
          <Link href="/editor" className="font-medium text-violet-700 hover:underline">editor</Link>{" "}
          and drag in a JPG, PNG or WebP. It never leaves your device.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Select the Text tool.</strong>{" "}
          Press <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">T</kbd>,
          then click anywhere on the photo where you want the text to start.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Type and style.</strong>{" "}
          Type your caption, then set the size, color and font. Sans-serif fonts
          read best at small sizes; bold weights survive busy backgrounds.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Position it.</strong>{" "}
          Switch to the Move tool (<kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">V</kbd>)
          and drag the text into place. Because text lives on its own layer, the
          photo underneath stays pristine.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Export.</strong>{" "}
          Download as PNG for crisp text edges or JPG for smaller files. No
          watermark, no signup.
        </li>
      </ol>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Making text readable on any photo
      </h2>
      <p className="mt-4 leading-relaxed text-slate-600">
        The number one reason text looks bad on photos is contrast — light text
        on a light sky disappears. Three fixes, in order of effort:
      </p>
      <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed text-slate-600">
        <li>
          <strong className="font-semibold text-slate-800">Pick the opposite tone.</strong>{" "}
          White text on dark areas, black text on bright areas. Move the text to
          a quieter part of the photo if you can.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Darken behind the text.</strong>{" "}
          Add a shape layer behind your caption, fill it dark, and drop its
          opacity to 40–60%. Instant readable banner.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Use a blend mode.</strong>{" "}
          Try the Overlay blend mode on a duplicate text layer for a subtle
          embossed look that reads on almost any background.
        </li>
      </ul>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Three classic use cases
      </h2>
      <h3 className="mt-6 text-lg font-bold text-slate-900">Memes</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Bold white sans-serif, top and bottom of the image, short punchy lines.
        Keep it under seven words per line — memes are read at a glance.
      </p>
      <h3 className="mt-6 text-lg font-bold text-slate-900">Watermarks</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Small text in a corner, 50–60% opacity. Visible enough to claim the
        photo, subtle enough not to ruin it. Because it&apos;s a separate
        layer, you can nudge the opacity until it feels right.
      </p>
      <h3 className="mt-6 text-lg font-bold text-slate-900">Thumbnails and titles</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Large, high-contrast type over the focal point of the image. Crop to
        16:9 first for YouTube, 1:1 for feeds — then place the title where
        eyes land first, usually the upper third.
      </p>

      <div className="mt-10">
        <SmartAd slot="pixelmint-guide-text" />
      </div>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Frequently asked questions
      </h2>
      <div className="mt-6 space-y-4">
        {faqs.map((f) => (
          <details key={f.q} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <summary className="cursor-pointer list-none text-base font-semibold text-slate-900 marker:hidden [&::-webkit-details-marker]:hidden">
              {f.q}
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
          </details>
        ))}
      </div>

      <div className="mt-10 rounded-2xl bg-violet-50 p-8 text-center">
        <h2 className="text-xl font-extrabold text-slate-900">
          Add text to your photo now
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Free, no signup — your photo never leaves your device.
        </p>
        <Link
          href="/editor"
          className="mt-5 inline-block rounded-2xl bg-violet-600 px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
        >
          Open the editor
        </Link>
      </div>

      <p className="mt-8 text-sm text-slate-500">
        Keep learning:{" "}
        <Link href="/guides/free-online-photo-editor-with-layers" className="font-medium text-violet-700 hover:underline">
          free online photo editor with layers: a complete guide
        </Link>{" "}
        ·{" "}
        <Link href="/guides/adjust-photo-levels-like-photoshop" className="font-medium text-violet-700 hover:underline">
          how to adjust photo levels like Photoshop
        </Link>
      </p>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
    </article>
  );
}
