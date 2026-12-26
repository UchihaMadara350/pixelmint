import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import ImageToPdfTool from "@/components/tools/ImageToPdfTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("image-to-pdf");

export const metadata: Metadata = {
  title: "Image to PDF Converter \u2014 Combine JPG/PNG Images into One PDF",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/image-to-pdf` },
  openGraph: {
    title: "Image to PDF Converter \u2014 Combine JPG/PNG Images into One PDF | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/image-to-pdf`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="image-to-pdf"
      intro={"Turn photos, scans and screenshots into a single PDF. Add as many images as you like, reorder the pages, choose A4, US Letter or fit-to-image page size with margins and auto orientation, and download. The PDF is built entirely in your browser \u2014 your documents are never uploaded, which is exactly what you want for ID scans and paperwork."}
      howTo={["Drop your images into the box above (JPG, PNG or WebP). Each image becomes one page.", "Reorder pages with the \u2191 \u2193 buttons and remove any you don't need.", "Pick a page size and margin, then click Convert. Landscape images automatically get landscape pages on A4/Letter."]}
      faqs={[{"q": "Are my images uploaded to a server?", "a": "No. The PDF is assembled in your browser from the images on your device. Nothing is transmitted \u2014 safe for ID documents, receipts and scans."}, {"q": "What happens to PNG transparency?", "a": "PDF pages are opaque, so transparent areas become white. Images are embedded as JPEG at your chosen quality and capped at 2480px on the long side to keep file sizes sane."}, {"q": "A4, Letter or fit-to-image \u2014 which should I pick?", "a": "A4 or Letter for documents you will print or submit (forms, assignments, applications). Fit-to-image when the PDF is just a container for the photos themselves, e.g. a portfolio or photo set."}, {"q": "Can I combine different-sized images?", "a": "Yes. On A4/Letter each image is scaled to fit its page with your margin; orientation is chosen per page, so portrait and landscape photos mix fine in one PDF."}]}
    >
      <ImageToPdfTool />
    </ToolShell>
  );
}
