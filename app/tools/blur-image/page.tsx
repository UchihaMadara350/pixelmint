import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import BlurTool from "@/components/tools/BlurTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("blur-image");

export const metadata: Metadata = {
  title: "Blur & Pixelate Image Online \u2014 Hide Faces, Plates & Text",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/blur-image` },
  openGraph: {
    title: "Blur & Pixelate Image Online \u2014 Hide Faces, Plates & Text | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/blur-image`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="blur-image"
      intro={"Hide sensitive parts of a photo before you share it: drag boxes over faces, number plates, addresses, phone numbers or anything private, and blur or pixelate just those regions. Add as many regions as you need, undo mistakes, and download. Your photo is processed on your device and never uploaded."}
      howTo={["Drop your photo into the box above.", "Choose Pixelate (safest for text and faces) or Blur, and set the strength.", "Drag a box over each area to hide. Repeat for every face or detail, then download the PNG or JPG."]}
      faqs={[{"q": "Pixelate or blur \u2014 which is safer?", "a": "Pixelate, at a large pixel size. Heavy pixelation destroys the information; a light blur can sometimes be partially reversed with sharpening tools. For number plates, documents and faces, use strong pixelation."}, {"q": "Can the hidden area be recovered?", "a": "Not from the downloaded file if the strength is high \u2014 the original pixels are replaced, not covered. But make sure the region fully covers the sensitive area, including reflections and shadows that might give it away."}, {"q": "Is my photo uploaded anywhere?", "a": "No. Everything happens in your browser \u2014 important, since you're usually blurring something private."}, {"q": "Does this remove EXIF/GPS data too?", "a": "The downloaded PNG/JPG is re-encoded from pixels, so camera EXIF and GPS data are not carried over. To strip metadata from the original file losslessly, use the EXIF viewer & remover tool."}]}
    >
      <BlurTool />
    </ToolShell>
  );
}
