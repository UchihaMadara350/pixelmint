import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import SvgToPngTool from "@/components/tools/SvgToPngTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("svg-to-png");

export const metadata: Metadata = {
  title: "SVG to PNG Converter \u2014 Rasterize SVG at Any Size, Free",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/svg-to-png` },
  openGraph: {
    title: "SVG to PNG Converter \u2014 Rasterize SVG at Any Size, Free | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/svg-to-png`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="svg-to-png"
      intro={"Convert SVG vector graphics to PNG, JPG or WebP at exactly the size you need. Upload an .svg file or paste SVG code, scale it up (vectors stay perfectly sharp), choose a transparent, white or custom background, and download. Perfect for logos, icons and illustrations that need to become regular images."}
      howTo={["Drop an .svg file, or paste SVG markup into the code box \u2014 the preview updates live.", "Pick a scale. A 100px logo at 8\u00d7 becomes a crisp 800px PNG; export larger than you need for retina screens.", "Choose background and format, then download. PNG and WebP keep transparency; JPG gets a white background."]}
      faqs={[{"q": "Why convert SVG to PNG at all?", "a": "Many places don't accept SVG: social media uploads, some CMSs, email, office documents, app stores. PNG is accepted everywhere and, exported large enough, looks identical."}, {"q": "Will the PNG be blurry?", "a": "No \u2014 SVG is vector math, not pixels. The image is re-drawn at your chosen output size, so a 16\u00d7 export is as sharp as the original. Just export at least as large as the biggest size you'll display."}, {"q": "My SVG uses a custom font / external image \u2014 what happens?", "a": "External resources referenced by the SVG are not loaded (browsers block them for security), so text may fall back to a default font and linked images may be missing. Convert text to outlines in your design tool for exact results."}, {"q": "Is my SVG uploaded?", "a": "No. Rendering happens in your browser; your artwork never leaves your device."}]}
    >
      <SvgToPngTool />
    </ToolShell>
  );
}
