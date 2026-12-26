import type { Metadata } from "next";
import Link from "next/link";
import SponsoredSection from "@/components/SponsoredSection";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Photo Editor Features — Layers, Blend Modes & More",
  description:
    "Every PixelMint feature: image/text/shape layers, 7 blend modes, Photoshop-style Levels, RGB curves, clone stamp, perspective crop, vignette, tilt-shift, batch resize, brush and eraser, text overlays, crop/rotate/resize, filters and PNG/JPG/WebP export — free, no signup.",
  alternates: { canonical: `${site.url}/features` },
  openGraph: {
    title: "Photo Editor Features — Layers, Blend Modes & More | PixelMint",
    description:
      "Every PixelMint feature: layers, blend modes, Levels, brush tools, text overlays, filters and free PNG/JPG export.",
    url: `${site.url}/features`,
  },
};

const groups = [
  {
    title: "Layers — the Photoshop workflow",
    items: [
      "Stack image, text and shape layers with live thumbnails",
      "Rename (double-click), reorder, duplicate and delete layers",
      "Per-layer opacity slider for fine control",
      "Full layer-stack undo/redo history — every step is reversible",
    ],
  },
  {
    title: "Blend modes",
    items: [
      "Normal, Multiply, Screen, Overlay, Darken, Lighten and Difference",
      "Create double exposures, light leaks and creative composites",
      "Blend any layer against everything below it, live",
    ],
  },
  {
    title: "Levels & adjustments",
    items: [
      "Photoshop-style Levels: shadows, gamma and highlights",
      "Live sliders: brightness, contrast, saturation, grayscale, sepia, blur, hue-rotate",
      "One-tap presets: Vintage, Black & White, Warm, Cold and Vivid",
      "Filters apply to the selected layer; reset any time without losing edits",
    ],
  },
  {
    title: "Brush, eraser & text tools",
    items: [
      "Freehand brush (B) and eraser (E) that paint onto layers",
      "Text tool (T): captions, titles and watermarks in seconds",
      "Choose size, color and font — click to place, drag to reposition",
    ],
  },
  {
    title: "Crop, rotate & straighten",
    items: [
      "Free-form crop plus 1:1, 4:3, 3:4, 16:9 and 9:16 presets",
      "Rotate in 90° steps, flip horizontally or vertically",
      "Crop, resize and rotate apply across all layers at once",
    ],
  },
  {
    title: "Resize & export",
    items: [
      "Resize by exact pixels or by percentage, with aspect-ratio lock",
      "Batch resize: queue many photos, resize them all, export one by one",
      "Export a flattened PNG for maximum quality",
      "JPG and WebP export with an adjustable quality slider",
      "Paste images straight from your clipboard, or start from a blank canvas",
      "No watermarks on your downloads — ever",
    ],
  },
  {
    title: "Pro retouching tools",
    items: [
      "RGB curves: draggable tone curves for Master, Red, Green and Blue channels",
      "Clone stamp: Alt+click to sample, paint over blemishes and photobombers",
      "Heal brush: feathered-edge cloning that blends patches into surroundings",
      "Perspective crop: drag four corners to straighten angled shots with a true projective warp",
      "Vignette with strength and feather controls",
      "Tilt-shift: sharp focus band with adjustable blur for the miniature look",
      "Every retouch is one undo step — experiment freely",
    ],
  },
  {
    title: "Private by design",
    items: [
      "Everything runs in your browser — photos never leave your device",
      "No account, no signup, no tracking of your images",
      "Works on desktop and mobile browsers",
    ],
  },
];

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: site.url },
    { "@type": "ListItem", position: 2, name: "Features", item: `${site.url}/features` },
  ],
};

export default function FeaturesPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Free Online Photo Editor Features
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">
        {site.name} packs a Photoshop-style layered workflow into a fast, free
        web app. Here&apos;s everything it can do —{" "}
        <Link href="/guides/free-online-photo-editor-with-layers" className="font-medium text-violet-700 hover:underline">
          learn how layers work in our guide
        </Link>
        .
      </p>

      <div className="mt-10 space-y-6">
        {groups.map((g) => (
          <section
            key={g.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <h2 className="text-xl font-bold text-slate-900">{g.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {g.items.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                  <span aria-hidden className="mt-0.5 font-bold text-violet-600">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-10">
        <SponsoredSection slot="pixelmint-features" />
      </div>

      <div className="mt-10 rounded-2xl bg-violet-50 p-8 text-center">
        <h2 className="text-xl font-extrabold text-slate-900">
          Ready to edit your first photo?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Open the editor, drop in a photo, and try layers for yourself.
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
