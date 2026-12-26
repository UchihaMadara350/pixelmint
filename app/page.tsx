import type { Metadata } from "next";
import Link from "next/link";
import SponsoredSection from "@/components/SponsoredSection";
import { site } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";

export const metadata: Metadata = {
  title: { absolute: "Free Online Photo Editor with Layers – PixelMint" },
  description:
    "Edit photos free online with layers, blend modes, levels, filters and text tools. No signup, no uploads — your photos never leave your device.",
  alternates: { canonical: site.url },
  openGraph: {
    title: "Free Online Photo Editor with Layers – PixelMint",
    description:
      "Edit photos free in your browser: layers, blend modes, levels, filters and text tools. No signup, no uploads — your photos never leave your device.",
    url: site.url,
  },
};

const features = [
  {
    title: "Real layers, like Photoshop",
    body: "Stack image, text and shape layers with thumbnails, rename, reorder, duplicate and delete. Each layer gets its own opacity control.",
  },
  {
    title: "Blend modes",
    body: "Normal, Multiply, Screen, Overlay, Darken, Lighten and Difference — blend layers together for double exposures and creative composites.",
  },
  {
    title: "Levels adjustment",
    body: "Photoshop-style Levels with shadows, gamma and highlights controls to fix exposure and nail the contrast of any photo.",
  },
  {
    title: "Brush, eraser & text tools",
    body: "Paint freehand, erase precisely, or drop in text with custom size, color and font — then drag it exactly where you want.",
  },
  {
    title: "Crop, resize & rotate",
    body: "Free crop plus 1:1, 4:3 and 16:9 presets, 90° rotation, flip, and resize by pixels or percentage with aspect lock.",
  },
  {
    title: "Filters & one-tap presets",
    body: "Live sliders for brightness, contrast, saturation and more, plus Vintage, B&W, Warm and Vivid presets — applied per layer.",
  },
  {
    title: "Full undo & redo",
    body: "A complete layer-stack history means every edit is reversible. Experiment freely — nothing is final until you download.",
  },
  {
    title: "100% private",
    body: "Your photos are processed entirely on your device. Nothing is uploaded, stored or seen by anyone but you.",
  },
  {
    title: "PNG, JPG & WebP export",
    body: "Flatten and download your layered edit as PNG for maximum quality, or JPG/WebP with an adjustable quality slider. No watermarks, ever.",
  },
  {
    title: "RGB curves",
    body: "Photoshop-style tone curves with draggable points for Master, Red, Green and Blue channels — precise contrast and color grading on any layer.",
  },
  {
    title: "Clone stamp & heal brush",
    body: "Alt+click to sample any area, then paint over blemishes, photobombers and dust spots. Heal mode feathers the edges for seamless fixes.",
  },
  {
    title: "Perspective crop",
    body: "Drag four corners to straighten photos of documents, screens and buildings shot at an angle — a true projective warp, applied to every layer.",
  },
  {
    title: "Vignette & tilt-shift",
    body: "Darken photo edges with a soft vignette, or fake the miniature look with a tilt-shift focus band and adjustable blur.",
  },
  {
    title: "Batch resize & export",
    body: "Queue up a folder of photos, resize them all by percentage, max dimension or exact size, and export every one in a single run.",
  },
];

const useCases = [
  {
    title: "Social media posts",
    body: "Crop to 1:1 or 16:9, punch up the colors with levels and filters, and stamp on a caption — ready for Instagram, WhatsApp or X in under a minute.",
  },
  {
    title: "Thumbnails & banners",
    body: "Layer text over your photo with a blend-mode background for YouTube thumbnails, blog banners and channel art.",
  },
  {
    title: "Memes & collages",
    body: "Stack image layers, blend them with Screen or Multiply, and add bold top-and-bottom text. Meme factory, zero installs.",
  },
  {
    title: "Product & listing photos",
    body: "Straighten, brighten and clean up photos for OLX, marketplace or shop listings — better photos sell faster.",
  },
  {
    title: "Profile pictures",
    body: "Crop a perfect square, fix the lighting with levels, and export a crisp avatar for LinkedIn or Instagram.",
  },
  {
    title: "Quick photo fixes",
    body: "Rotate a crooked shot, rescue an underexposed photo, or remove a color cast — the everyday fixes, done in seconds.",
  },
];

const steps = [
  {
    n: "1",
    title: "Open a photo",
    body: "Drag and drop a JPG, PNG or WebP into the editor — or pick one from your device. It loads instantly and never leaves your browser.",
  },
  {
    n: "2",
    title: "Edit with layers",
    body: "Crop, rotate, stack layers, tune light and color with Levels, try blend modes and filters, or stamp on text.",
  },
  {
    n: "3",
    title: "Download",
    body: "Export a flattened PNG or JPG with adjustable quality. No watermark, no account, no catch.",
  },
];

const guides = [
  {
    href: "/guides/free-online-photo-editor-with-layers",
    title: "Free online photo editor with layers: a complete guide",
    body: "What layers are, how blend modes work, and a step-by-step workflow for your first layered edit.",
  },
  {
    href: "/guides/add-text-to-photo-online",
    title: "How to add text to a photo online",
    body: "Captions, watermarks and memes — placing, styling and exporting text on any photo in seconds.",
  },
  {
    href: "/guides/adjust-photo-levels-like-photoshop",
    title: "How to adjust photo levels like Photoshop",
    body: "Shadows, gamma and highlights explained — rescue dark photos and fix contrast without any software.",
  },
];

const faqs = [
  {
    q: "Is PixelMint really free?",
    a: "Yes. Every editing feature — layers, blend modes, levels, filters, text tools — is free with no account and no watermarks on your downloads. The site is supported by advertising, which is why it's free.",
  },
  {
    q: "Are my photos uploaded anywhere?",
    a: "No. All editing happens locally in your web browser using the Canvas API. Your photos never leave your device, and we never see or store them.",
  },
  {
    q: "Does PixelMint have layers like Photoshop?",
    a: "Yes. You can stack image, text and shape layers, reorder them, change each layer's opacity, and apply blend modes (Multiply, Screen, Overlay and more). Edits export as a flattened PNG or JPG.",
  },
  {
    q: "Which formats can I open and save?",
    a: "You can open JPG, PNG and WebP files (or paste straight from your clipboard), and export your edited photo as PNG, JPG or WebP (with a quality setting for JPG/WebP).",
  },
  {
    q: "Does it work on my phone?",
    a: "Yes. The editor is designed to work on mobile browsers too — the toolbar scrolls horizontally and the panels stack below your photo.",
  },
  {
    q: "Can I undo a mistake?",
    a: "Yes — the editor keeps a full layer-stack undo/redo history. Filters and adjustments on the selected layer can also be reset any time.",
  },
];

const softwareAppJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: site.name,
  url: site.url,
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Web",
  description:
    "Free online photo editor with layers, blend modes, levels, filters and text tools. Runs entirely in the browser — no signup, no uploads.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  featureList:
    "Layers, Blend modes, Levels adjustment, RGB curves, Clone stamp and heal brush, Perspective crop, Vignette and tilt-shift, Batch resize, Brush and eraser tools, Text overlays, Crop and rotate, Photo filters, PNG and JPG export",
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: site.url },
  ],
};

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-violet-50 via-white to-white">
        <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-violet-700">
            Free · No signup · Private by design
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            Free Online Photo Editor with Layers
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
            Crop, rotate, stack layers, blend them, tune levels, apply filters
            and add text — a Photoshop-style editor that runs entirely in your
            browser. Your photos never leave your device.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/editor"
              className="w-full rounded-2xl bg-violet-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700 sm:w-auto"
            >
              Open the editor
            </Link>
            <Link
              href="/features"
              className="w-full rounded-2xl border border-slate-300 bg-white px-8 py-4 text-base font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 sm:w-auto"
            >
              See all features
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            Works with JPG, PNG and WebP · Nothing to install
          </p>
        </div>
      </section>

      <SponsoredSection slot="pixelmint-home-top" className="pt-4" />

      {/* Feature grid */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          A real layer-based photo editor, free in your browser
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
          Not a toy with three sliders — the layered workflow professionals use,
          without the price tag or the install.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Use cases */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          What can you make with a free online photo editor?
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((u) => (
            <div key={u.title} className="rounded-2xl bg-slate-50 p-6">
              <h3 className="text-base font-bold text-slate-900">{u.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{u.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Edit a photo in three steps
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-2xl bg-violet-50 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-base font-extrabold text-white">
                {s.n}
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link
            href="/editor"
            className="inline-block rounded-2xl bg-violet-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
          >
            Try it now — it&apos;s free
          </Link>
        </div>
      </section>

      {/* Standalone tools */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Quick image tools, same privacy
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
          Single-purpose tools for the jobs around editing — all free, all running
          on your device.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((t) => (
            <Link
              key={t.slug}
              href={`/tools/${t.slug}`}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-violet-300 hover:shadow-md"
            >
              <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.short}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-violet-700">
                Use the tool →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Guides */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Learn photo editing, free
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
          Step-by-step guides that teach you the techniques — then let you try
          them instantly in the editor.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {guides.map((g) => (
            <Link
              key={g.href}
              href={g.href}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-violet-300 hover:shadow-md"
            >
              <h3 className="text-base font-bold text-slate-900">{g.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{g.body}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-violet-700">
                Read the guide →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* SEO content */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Why edit photos online with {site.name}?
          </h2>
          <div className="mt-6 space-y-5 leading-relaxed text-slate-600">
            <p>
              Most people don&apos;t need professional software to fix up a photo.
              You want to straighten a crooked shot, crop out a photobomber,
              brighten a dark picture, or add a caption for social media — and
              you want it done in a minute, not after installing a 2&nbsp;GB
              program and creating an account.
            </p>
            <p>
              {site.name} is a free online photo editor built around{" "}
              <strong className="font-semibold text-slate-800">layers</strong> —
              the same workflow Photoshop uses. Stack image, text and shape
              layers, blend them with modes like Multiply and Screen, fix
              exposure with Photoshop-style Levels, and paint with brush tools.
              Open a photo, make your edits with live previews, and download the
              result. There&apos;s no signup, no subscription, and no watermark
              stamped on your work.
            </p>
            <h3 className="pt-2 text-lg font-bold text-slate-900">
              Private by design
            </h3>
            <p>
              Many online editors upload your photos to their servers. {site.name}{" "}
              doesn&apos;t — your images are processed locally on your own device
              and never transmitted anywhere. That also means it works fast,
              since there&apos;s no waiting on uploads or downloads.
            </p>
            <h3 className="pt-2 text-lg font-bold text-slate-900">
              How is it free?
            </h3>
            <p>
              {site.name} is supported by advertising, which keeps every editing
              feature free for everyone. You can read exactly how advertising
              works on this site in our{" "}
              <Link href="/privacy" className="font-medium text-violet-700 hover:underline">
                privacy policy
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">
          Frequently asked questions
        </h2>
        <div className="mt-8 space-y-4">
          {faqs.map((f) => (
            <details
              key={f.q}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <summary className="cursor-pointer list-none text-base font-semibold text-slate-900 marker:hidden [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span className="text-violet-600 transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-10">
          <SponsoredSection slot="pixelmint-home-bottom" />
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </div>
  );
}
