import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import PaletteTool from "@/components/tools/PaletteTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("color-palette-extractor");

export const metadata: Metadata = {
  title: "Color Palette Extractor \u2014 Get HEX, RGB & HSL Colors from an Image",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/color-palette-extractor` },
  openGraph: {
    title: "Color Palette Extractor \u2014 Get HEX, RGB & HSL Colors from an Image | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/color-palette-extractor`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="color-palette-extractor"
      intro={"Upload any image and get its dominant colors as a ready-to-use palette \u2014 HEX, RGB and HSL codes, each with the share of the image it covers. Click a swatch to copy it, export CSS variables for your stylesheet, download JSON for your design tokens, or save a swatch-strip PNG to share."}
      howTo={["Drop an image, screenshot or design into the box above.", "Adjust how many colors to extract (2\u201312). Colors are sorted by how much of the image each covers.", "Click any swatch to copy its HEX code, or export the whole palette as CSS variables, JSON or a PNG."]}
      faqs={[{"q": "How are the colors chosen?", "a": "The image is downscaled and its pixels are grouped with median-cut quantization, splitting at the largest color gaps so distinct colors stay distinct. Each swatch is the average of its group, weighted by coverage."}, {"q": "Can I use the palette in CSS?", "a": "Yes \u2014 \u201cCopy as CSS variables\u201d gives you a :root block with --color-1, --color-2, \u2026 ready to paste into a stylesheet. The JSON download includes HEX, RGB, HSL and coverage share for design-token pipelines."}, {"q": "Is my image uploaded anywhere?", "a": "No. Extraction runs on a downscaled copy inside your browser; the image never leaves your device."}, {"q": "Why do I get fewer colors than I asked for?", "a": "If the image has only a few distinct colors (a logo, a flat illustration), identical groups are merged \u2014 you get the real palette instead of near-duplicate swatches."}]}
    >
      <PaletteTool />
    </ToolShell>
  );
}
