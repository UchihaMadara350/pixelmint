import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import MemeTool from "@/components/tools/MemeTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("meme-maker");

export const metadata: Metadata = {
  title: "Meme Maker \u2014 Classic Top & Bottom Text, No Watermark",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/meme-maker` },
  openGraph: {
    title: "Meme Maker \u2014 Classic Top & Bottom Text, No Watermark | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/meme-maker`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="meme-maker"
      intro={"Make a classic meme in seconds: drop an image, type your top and bottom captions, and download. Bold white Impact-style letters with the black outline, auto-fitting so long captions wrap and shrink instead of running off the edge. No watermark, no signup, no app to install."}
      howTo={["Drop your image into the box above.", "Type the top and bottom captions. Leave one empty for a single-caption meme.", "Adjust text size if you like, then download PNG (sharpest) or JPG (smaller)."]}
      faqs={[{"q": "Is there a watermark?", "a": "No. Your meme downloads clean, at the image's full resolution (capped at 1600px on the long side)."}, {"q": "What font is that?", "a": "The classic meme look: Impact (with Arial Black as fallback on systems without Impact), white fill, thick black outline, all caps. You can turn the all-caps off."}, {"q": "My caption is long \u2014 will it fit?", "a": "Yes. Captions wrap onto multiple lines and the font shrinks automatically to fit the image width and a sensible height, so text never spills off the sides."}, {"q": "Are my images uploaded?", "a": "No \u2014 the meme is drawn in your browser and downloaded straight to your device."}]}
    >
      <MemeTool />
    </ToolShell>
  );
}
