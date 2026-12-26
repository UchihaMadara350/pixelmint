import Link from "next/link";
import SponsoredSection from "@/components/SponsoredSection";
import { TOOLS, toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

export interface ToolFaq {
  q: string;
  a: string;
}

interface ToolShellProps {
  slug: string;
  intro: string;
  howTo: string[];
  faqs: ToolFaq[];
  children: React.ReactNode;
}

/** Shared SEO shell for standalone tools: H1, tool UI, how-to, FAQ + JSON-LD, related tools. */
export default function ToolShell({ slug, intro, howTo, faqs, children }: ToolShellProps) {
  const tool = toolBySlug(slug);
  const url = `${site.url}/tools/${slug}`;
  const related = TOOLS.filter((t) => t.slug !== slug).slice(0, 4);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${tool.title} — ${site.name}`,
      url,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      description: tool.description,
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.url },
        { "@type": "ListItem", position: 2, name: "Tools", item: `${site.url}/tools` },
        { "@type": "ListItem", position: 3, name: tool.title, item: url },
      ],
    },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span aria-hidden className="mx-2">/</span>
        <Link href="/tools" className="hover:underline">Tools</Link>
        <span aria-hidden className="mx-2">/</span>
        <span aria-current="page" className="text-slate-700">{tool.title}</span>
      </nav>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        {tool.title}
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">{intro}</p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-violet-700">
        Free · No signup · Files never leave your device
      </p>

      <div className="mt-8">{children}</div>

      <div className="mt-10">
        <SponsoredSection slot={`pixelmint-tool-${slug}`} className="!px-0" />
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
          How to use the {tool.title.toLowerCase()}
        </h2>
        <ol className="mt-5 space-y-3">
          {howTo.map((step, i) => (
            <li key={i} className="flex gap-3 leading-relaxed text-slate-600">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-extrabold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Frequently asked questions
        </h2>
        <div className="mt-6 space-y-4">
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
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
          More free image tools
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {related.map((t) => (
            <Link
              key={t.slug}
              href={`/tools/${t.slug}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-300 hover:shadow-md"
            >
              <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t.short}</p>
            </Link>
          ))}
        </div>
        <p className="mt-6 text-sm leading-relaxed text-slate-600">
          Need full editing — layers, filters, curves, clone stamp? Open the{" "}
          <Link href="/editor" className="font-semibold text-violet-700 hover:underline">
            free PixelMint photo editor
          </Link>
          .
        </p>
      </section>

      {jsonLd.map((ld, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      ))}
    </div>
  );
}
