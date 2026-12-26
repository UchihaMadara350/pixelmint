import type { Metadata } from "next";
import ToolShell from "@/components/tools/ToolShell";
import AvatarTool from "@/components/tools/AvatarTool";
import { toolBySlug } from "@/lib/tools/registry";
import { site } from "@/lib/site";

const tool = toolBySlug("avatar-cropper");

export const metadata: Metadata = {
  title: "Avatar Cropper \u2014 Circle & Rounded Profile Pictures, Free",
  description: tool.description,
  alternates: { canonical: `${site.url}/tools/avatar-cropper` },
  openGraph: {
    title: "Avatar Cropper \u2014 Circle & Rounded Profile Pictures, Free | PixelMint",
    description: tool.description,
    url: `${site.url}/tools/avatar-cropper`,
  },
};

export default function Page() {
  return (
    <ToolShell
      slug="avatar-cropper"
      intro={"Crop any photo into a perfect profile picture: circle, rounded-corner or square, with drag-to-position and zoom. Export 256, 512 or 1024px PNGs with transparent corners that look right on any background \u2014 for Discord, WhatsApp, LinkedIn, GitHub, forums and anywhere else a round avatar is expected."}
      howTo={["Drop your photo into the box above.", "Pick a shape, drag the photo to frame your face, and zoom until it fills the crop nicely.", "Choose an output size (512\u00d7512 suits almost everywhere) and download the PNG."]}
      faqs={[{"q": "Why transparent corners?", "a": "A circle or rounded avatar saved as a rectangle has corners. With transparency, the corners show whatever background the app uses \u2014 no white squares on dark mode. Keep PNG format to preserve it."}, {"q": "What size should I export?", "a": "512\u00d7512 is the sweet spot: sharp on retina displays, accepted everywhere, small file. Use 1024\u00d71024 if the platform shows large profile photos, 256\u00d7256 for tiny forum avatars."}, {"q": "Will my photo be uploaded?", "a": "No. Cropping happens in your browser; the photo never leaves your device."}, {"q": "Can I use this for a logo?", "a": "Yes \u2014 the rounded-corner and circle crops with transparent corners work well for app icons and social logos too. For a full favicon set, try the favicon generator."}]}
    >
      <AvatarTool />
    </ToolShell>
  );
}
