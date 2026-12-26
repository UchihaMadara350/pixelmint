import type { Metadata } from "next";
import Link from "next/link";
import SmartAd from "@/components/SmartAd";
import { site } from "@/lib/site";

const slug = "adjust-photo-levels-like-photoshop";

export const metadata: Metadata = {
  title: { absolute: "Photo Levels Like Photoshop – Free Online Guide | PixelMint" },
  description:
    "Learn to adjust photo levels like Photoshop free online: shadows, gamma and highlights explained, with a step-by-step fix for dark or flat photos.",
  alternates: { canonical: `${site.url}/guides/${slug}` },
  openGraph: {
    title: "Photo Levels Like Photoshop – Free Online Guide | PixelMint",
    description:
      "Shadows, gamma and highlights explained in plain English — rescue dark photos and fix flat contrast without installing anything.",
    url: `${site.url}/guides/${slug}`,
  },
};

const faqs = [
  {
    q: "Are Levels better than brightness and contrast sliders?",
    a: "Yes, for most fixes. Brightness shifts everything uniformly, which washes out photos. Levels let you target shadows, midtones and highlights separately, so you can lift a dark foreground without blowing out the sky.",
  },
  {
    q: "Can Levels fix a very dark photo?",
    a: "To a point. Raising gamma and lifting shadows can rescue an underexposed shot, but pushing too far introduces noise. If the photo is nearly black, even Photoshop can't recover detail that was never captured.",
  },
  {
    q: "Do Levels work on phone photos?",
    a: "Absolutely. Phone photos — especially indoor and night shots — are the biggest beneficiaries. Open the JPG in the free editor and apply Levels to the photo layer.",
  },
];

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "How to adjust photo levels like Photoshop",
  description:
    "Shadows, gamma and highlights explained in plain English — rescue dark photos and fix flat contrast without installing anything.",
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
    { "@type": "ListItem", position: 3, name: "Photo Levels Guide", item: `${site.url}/guides/${slug}` },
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

export default function LevelsGuidePage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden className="mx-2">/</span>
        <Link href="/guides" className="hover:underline">Guides</Link>
        <span aria-hidden className="mx-2">/</span>
        <span aria-current="page" className="text-slate-700">Levels guide</span>
      </nav>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        How to adjust photo levels like Photoshop
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        Levels is the most powerful &ldquo;fix my photo&rdquo; tool ever made —
        and the least understood. Three sliders can rescue an underexposed
        shot, add punch to a flat grey day, and correct a color cast, all in
        under a minute. Here&apos;s what each slider does, in plain English,
        using the free Levels tool in{" "}
        <Link href="/editor" className="font-medium text-violet-700 hover:underline">
          PixelMint&apos;s online photo editor
        </Link>
        .
      </p>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        What &ldquo;levels&rdquo; actually means
      </h2>
      <p className="mt-4 leading-relaxed text-slate-600">
        Every photo is made of tones from pure black to pure white. Levels
        splits those tones into three zones and lets you remap each one:
      </p>
      <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed text-slate-600">
        <li>
          <strong className="font-semibold text-slate-800">Shadows</strong> — the
          darkest parts of the image. Moving this slider decides what counts as
          &ldquo;black.&rdquo;
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Gamma (midtones)</strong> —
          everything in the middle: skin, walls, grass, most of what you
          actually look at. This is the slider you&apos;ll touch most.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Highlights</strong> — the
          brightest parts: skies, lamps, reflections. This slider decides what
          counts as &ldquo;white.&rdquo;
        </li>
      </ul>
      <p className="mt-4 leading-relaxed text-slate-600">
        A &ldquo;flat&rdquo; photo is one where nothing is truly black and
        nothing is truly white — everything sits in a muddy middle. Levels
        fixes that by stretching the tones back out to the full range.
      </p>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Step-by-step: rescue a dark, flat photo
      </h2>
      <ol className="mt-4 list-decimal space-y-3 pl-6 leading-relaxed text-slate-600">
        <li>
          <strong className="font-semibold text-slate-800">Open the photo and select its layer.</strong>{" "}
          In the{" "}
          <Link href="/editor" className="font-medium text-violet-700 hover:underline">editor</Link>,
          load your image and make sure the photo layer — not a text layer — is
          selected. Levels applies to the selected layer only.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Set the shadows.</strong>{" "}
          Drag the shadows slider until the darkest part of the photo just
          turns black. Stop the moment detail starts disappearing into pure
          black — crushed shadows can&apos;t be recovered.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Set the highlights.</strong>{" "}
          Drag the highlights slider until the brightest area just turns white.
          If the sky starts &ldquo;blowing out&rdquo; into a white blob, back
          off slightly.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Lift the gamma.</strong>{" "}
          Now raise gamma until faces and midtones look natural. This is the
          magic step for dark indoor shots: the subject brightens while the
          blacks you set in step 2 stay rich.
        </li>
        <li>
          <strong className="font-semibold text-slate-800">Compare and export.</strong>{" "}
          Toggle the adjustment off and on to check you&apos;ve improved things
          rather than just changed them. Then export as PNG or JPG.
        </li>
      </ol>

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
        Three classic fixes
      </h2>
      <h3 className="mt-6 text-lg font-bold text-slate-900">The grey, washed-out day</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Pull shadows down and highlights up until the image spans the full
        range. Flat daylight photos transform — suddenly there are real blacks
        and whites again.
      </p>
      <h3 className="mt-6 text-lg font-bold text-slate-900">The too-dark indoor shot</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Leave shadows mostly alone, raise gamma generously. You&apos;re lifting
        the midtones where people&apos;s faces live, without turning the
        background into grey mush.
      </p>
      <h3 className="mt-6 text-lg font-bold text-slate-900">The harsh sunny photo</h3>
      <p className="mt-2 leading-relaxed text-slate-600">
        Lower highlights to recover sky detail, then nudge shadows up slightly
        to open up the dark areas. Harsh noon light becomes almost golden-hour.
      </p>

      <div className="mt-10">
        <SmartAd slot="pixelmint-guide-levels" />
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
          Fix your photo&apos;s levels now
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Free Photoshop-style Levels in your browser — no signup, no uploads.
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
        <Link href="/guides/add-text-to-photo-online" className="font-medium text-violet-700 hover:underline">
          how to add text to a photo online
        </Link>
      </p>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
    </article>
  );
}
