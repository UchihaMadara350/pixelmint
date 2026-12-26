import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import ExifTool from "@/components/tools/ExifTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("exif-viewer");

export const metadata: Metadata = {
  title: "EXIF Viewer & Metadata Remover \u2014 See & Strip Photo Data Free",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/exif-viewer` },
  openGraph: {
    title: "EXIF Viewer & Metadata Remover \u2014 See & Strip Photo Data Free | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/exif-viewer`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="exif-viewer"
      intro={"Photos from phones and cameras carry hidden EXIF data: camera model, settings, the date taken \u2014 and often the exact GPS location. Drop a photo here to see everything inside it, then download a copy with the metadata removed. The removal is lossless: the picture itself is copied byte-for-byte, only the metadata is cut out."}
      howTo={["Drop a JPEG or PNG photo into the box above (a photo straight from a phone or camera has the richest EXIF data).", "Read the table: camera make and model, exposure, aperture, ISO, focal length, date taken \u2014 and GPS coordinates if the photo has them.", "Click \u201cDownload copy without metadata\u201d to save a clean copy. Share that one instead of the original."]}
      faqs={[{"q": "What is EXIF data?", "a": "EXIF (Exchangeable Image File Format) is metadata cameras embed in photos: camera model, lens, exposure settings, date and time, and \u2014 if location tagging was on \u2014 GPS coordinates of where the photo was taken."}, {"q": "Does removing EXIF reduce image quality?", "a": "No. This tool cuts the metadata segments out of the file without re-encoding the picture, so the image data is byte-for-byte identical. The ICC color profile is kept so colors stay accurate."}, {"q": "Are my photos uploaded to a server?", "a": "No. The file is read and processed entirely in your browser. Nothing is uploaded, stored or seen by anyone \u2014 which matters, because the whole point is keeping location data private."}, {"q": "Why does my photo show no EXIF data?", "a": "Screenshots never have camera EXIF, and most social apps and messaging services strip it when you share. Photos edited and re-exported by many editors also lose some or all EXIF."}, {"q": "Which formats are supported?", "a": "JPEG (where camera EXIF lives) and PNG (text chunks and eXIf). For other formats, open the image in the PixelMint editor and export as JPG or PNG \u2014 the export carries no EXIF."}]}
    >
      <ExifTool />
    </ToolShell>
  );
}
