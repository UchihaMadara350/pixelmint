import type { Metadata } from "next";
import Link from "next/link";
import SmartAd from "@/components/SmartAd";
import { site } from "@/lib/site";

const slug = "free-online-photo-editor-with-layers";

export const metadata: Metadata = {
  title: { absolute: "Free Online Photo Editor with Layers – Guide | PixelMint" },
  description:
    "Learn how layers work in a free online photo editor: stacking images, blend modes, opacity and a step-by-step workflow for your first layered edit.",
  alternates: { canonical: `${site.url}/guides/${slug}` },
  openGraph: {
    title: "Free Online Photo Editor with Layers – Guide | PixelMint",
    description:
      "What layers are, how blend modes work, and a step-by-step workflow for your first layered edit — no Photoshop needed.",
    url: `${site.url}/guides/${slug}`,
  },
};

const faqs = [
  {
    q: "Can I really use layers without Photoshop?",
    a: "Yes. PixelMint gives you a real layer stack in the browser: image, text and shape layers with reorder, opacity and blend modes — the same core workflow Photoshop uses, free and with no signup.",
  },
  {
    q: "How many layers can I add?",
    a: "As many as your project needs. Each layer appears in the layers panel with a thumbnail, so you can select, rename, reorder, duplicate or delete any of them at any time.",
  },
  {
    q: "Do layers work on my phone?",
    a: "Yes. The layers panel works in mobile browsers — tap a layer to select it, then use the same move, opacity and blend controls as on desktop.",
  },
];

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Free online photo editor with layers: a complete guide",
  description:
    "What layers are, how blend modes and opacity work, and a step-by-step workflow for your first layered edit in a free online photo editor.",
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
    { "@type": "ListItem", position: 3, name: "Photo Editor with Layers Guide", item: `${site.url}/guides/${slug}` },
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

export default function LayersGuidePage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden className="mx-2">/</span>
        <Link href="/guides" className="hover:underline">Guides</Link>
        <span aria-hidden className="mx-2">/</span>
        <span aria-current="page" className="text-slate-700">Layers guide</span>
      </nav>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Free online photo editor with layers: a complete guide
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        Layers are the single biggest difference between a toy editor and a
        serious one. Once you understand them, edits that felt impossible —
        text over photos, double exposures, clean composites — become trivial.
        Here&apos;s how layers work, and how to use them in a{" "}
        <Link href="/editor" className="font-medium text-violet-700 hover:underline">
          free online photo editor
        </Link>{" "}
        with zero installs.
      </p>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        What is a layer, exactly?
      </h2>
      <p className="mt-4 leading-relaxed text-slate-600">
        Think of layers as transparent sheets stacked on top of each other. The
        bottom sheet is your photo; every sheet above it adds something new —
        a piece of text, another image, a shape — without touching what&apos;s
        underneath. You can move, hide, recolor or delete any sheet
        independently, and the sheets below stay exactly as they were.
      </p>
      <p className="mt-4 leading-relaxed text-slate-600">
        That independence is the whole point. In a flat editor, stamping text
        onto a photo is permanent: move it and you smear the pixels underneath.
        With layers, the text lives on its own sheet — drag it anywhere, change
        its color, or delete it, and your photo is untouched. This is the
        workflow Photoshop popularized, and it&apos;s now available free in your
        browser.
      </p>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        The three layer controls that matter
      </h2>
      <h3 className="mt-6 text-lg font-bold text-slate-900">1. Order</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Layers at the top of the stack appear in front of layers below them. In
        PixelMint&apos;s layers panel you can drag layers to reorder them, so a
        caption that&apos;s hiding behind a photo can be pulled to the front in
        one motion.
      </p>
      <h3 className="mt-6 text-lg font-bold text-slate-900">2. Opacity</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Opacity controls how see-through a layer is. Drop a text layer to 60%
        opacity and the photo shows through it — perfect for subtle watermarks.
        Each layer gets its own opacity slider, so you can fade one element
        without affecting the rest.
      </p>
      <h3 className="mt-6 text-lg font-bold text-slate-900">3. Blend modes</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Blend modes change <em>how</em> a layer mixes with everything beneath
        it, instead of just covering it up. The useful ones to learn first:
      </p>
      <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed text-slate-600">
        <li><strong className="font-semibold text-slate-800">Multiply</strong> darkens — great for adding texture or shadows over a photo.</li>
        <li><strong className="font-semibold text-slate-800">Screen</strong> lightens — the classic trick for double exposures and glow effects.</li>
        <li><strong className="font-semibold text-slate-800">Overlay</strong> boosts contrast — punchy, dramatic looks in one click.</li>
      </ul>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Step-by-step: your first layered edit
      </h2>
      <ol className="mt-4 list-decimal space-y-3 pl-6 leading-relaxed text-slate-600">
        <li>
          <strong className="font-semibold text-slate-800">Open the editor and load a photo.</strong>{" "}
          Drag a JPG, PNG or WebP into{" "}
          <Link href="/editor" className="font-medium text-violet-700 hover:underline">PixelMint</Link> —
          it becomes your background layer. Nothing is uploaded; it stays on your device.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Add a text layer.</strong>{" "}
          Press T, click on the photo, and type a caption. Pick a size, color and
          font. The text appears as its own layer in the layers panel.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Position it.</strong>{" "}
          Select the Move tool (V) and drag the text where you want it. Because
          it&apos;s a separate layer, the photo underneath is never disturbed.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Try a blend mode.</strong>{" "}
          Add a second image as a new layer, select it, and switch its blend
          mode to Screen. Watch the two photos merge into a double exposure —
          then dial the opacity to taste.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Fix the light.</strong>{" "}
          Select your photo layer and open Levels (shadows, gamma, highlights)
          to rescue the exposure without touching your text.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Export.</strong>{" "}
          Download a flattened PNG or JPG. Made a mistake? The full layer-stack
          undo history has you covered.
        </li>
      </ol>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Common beginner mistakes
      </h2>
      <p className="mt-4 leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">Editing the wrong layer.</strong>{" "}
        Filters and Levels apply to the selected layer only. If a filter
        &ldquo;does nothing,&rdquo; check the layers panel — you probably have
        the text layer selected instead of the photo.
      </p>
      <p className="mt-4 leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">Flattening too early.</strong>{" "}
        There&apos;s no need to merge layers until export. Keep everything
        separate while you work so every element stays editable.
      </p>
      <p className="mt-4 leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">Ignoring blend modes.</strong>{" "}
        Most beginners only use opacity. Spend five minutes cycling a top layer
        through Multiply, Screen and Overlay — it&apos;s the fastest way to
        make an edit look designed rather than pasted.
      </p>

      <div className="mt-10">
        <SmartAd slot="pixelmint-guide-layers" />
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
          Try layers right now
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Open the free editor and follow the steps above — no signup needed.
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
        <Link href="/guides/add-text-to-photo-online" className="font-medium text-violet-700 hover:underline">
          how to add text to a photo online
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
