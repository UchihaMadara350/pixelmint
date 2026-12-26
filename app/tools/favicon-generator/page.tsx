import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import FaviconTool from "@/components/tools/FaviconTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("favicon-generator");

export const metadata: Metadata = {
  title: "Favicon Generator \u2014 favicon.ico, PNG Icons & Manifest, Free",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/favicon-generator` },
  openGraph: {
    title: "Favicon Generator \u2014 favicon.ico, PNG Icons & Manifest, Free | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/favicon-generator`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="favicon-generator"
      intro={"Make a complete favicon set for your website: favicon.ico with 16/32/48px sizes, PNG icons from 16 to 512px, the 180px apple-touch-icon, android-chrome icons and a site.webmanifest \u2014 plus the HTML snippet to paste into your <head>. Start from a logo image, or design a simple letter icon with your brand colors."}
      howTo={["Choose a source: type a letter (or emoji) and pick colors, or drop your logo image \u2014 square, 512\u00d7512 or larger works best.", "Check the previews at 48, 32 and 16px. If the 16px version is unreadable, simplify: one bold letter beats a detailed logo.", "Download the full pack, put the files in your site's public root, and paste the HTML snippet into your <head>."]}
      faqs={[{"q": "What sizes does a favicon need in 2026?", "a": "The practical set: favicon.ico (16+32+48px inside one file) for browsers and bookmarks, 180\u00d7180 apple-touch-icon for iOS home screens, and 192\u00d7192 + 512\u00d7512 PNGs referenced by site.webmanifest for Android and PWAs. This generator produces all of them."}, {"q": "Should I use a logo or a letter?", "a": "At 16\u00d716 pixels, detail disappears. A single bold letter or simple shape on a strong background stays recognizable in a browser tab; detailed logos turn to mush. If your logo is simple and bold, use it \u2014 check the 16px preview."}, {"q": "Where do I put the files?", "a": "In your website's public root directory (so they are served at /favicon.ico, /apple-touch-icon.png, etc.), then paste the provided <link> tags into the <head> of your pages."}, {"q": "Is anything uploaded?", "a": "No \u2014 icons are drawn and packaged entirely in your browser."}]}
    >
      <FaviconTool />
    </ToolShell>
  );
}
