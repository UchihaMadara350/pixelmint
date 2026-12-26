import type { Metadata } from "next";
import Editor from "@/components/editor/Editor";
import SponsoredSection from "@/components/SponsoredSection";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Free Online Photo Editor — Layers, Filters, Text & More",
  description:
    "Edit photos free in your browser with layers, blend modes, levels, RGB curves, clone stamp, perspective crop, vignette, tilt-shift, batch resize, filters and text tools. Crop, rotate, resize and export PNG/JPG. No signup, no uploads — your photos never leave your device.",
  keywords: [
    "free online photo editor",
    "photo editor with layers",
    "edit photos online free",
    "crop image online",
    "resize image online",
    "rotate image online",
    "photo filters online",
    "add text to photo online",
    "adjust brightness photo online",
    "blend modes online",
  ],
  alternates: { canonical: `${site.url}/editor` },
  openGraph: {
    title: "Free Online Photo Editor — Layers, Filters, Text & More | PixelMint",
    description:
      "Edit photos free in your browser with layers, blend modes, levels, filters and text tools. No signup, no uploads.",
    url: `${site.url}/editor`,
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: site.url },
    { "@type": "ListItem", position: 2, name: "Editor", item: `${site.url}/editor` },
  ],
};

export default function EditorPage() {
  return (
    <div>
      <Editor />
      <div className="py-8">
        <SponsoredSection slot="pixelmint-editor-bottom" />
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </div>
  );
}
