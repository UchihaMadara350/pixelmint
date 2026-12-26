import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `About — ${site.name}`,
  description: `What ${site.name} is: a free online photo editor that runs entirely in your browser. No signup, no uploads, no watermarks.`,
  alternates: { canonical: `${site.url}/about` },
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        About {site.name}
      </h1>
      <div className="mt-8 space-y-6 leading-relaxed text-slate-600">
        <p>
          {site.name} is a free online photo editor for everyday edits: cropping,
          rotating, resizing, adjusting light and color, applying filters, and
          adding text to photos. It&apos;s designed to do in a minute what
          professional software makes complicated.
        </p>
        <p>
          The whole editor runs inside your web browser using standard web
          technology — there&apos;s nothing to install and no account to create.
          Open a photo, edit it, download the result. That&apos;s the entire
          workflow.
        </p>
        <h2 className="pt-2 text-xl font-bold text-slate-900">Privacy first</h2>
        <p>
          Unlike many online editors, {site.name} never uploads your photos to a
          server. Every pixel is processed locally on your own device, so your
          pictures stay yours. We couldn&apos;t see your photos even if we
          wanted to.
        </p>
        <h2 className="pt-2 text-xl font-bold text-slate-900">Why it&apos;s free</h2>
        <p>
          {site.name} is supported by advertising, which keeps all editing
          features free with no watermarks on your downloads. See our{" "}
          <Link href="/privacy" className="font-medium text-violet-700 hover:underline">
            privacy policy
          </Link>{" "}
          for exactly how advertising works here.
        </p>
        <h2 className="pt-2 text-xl font-bold text-slate-900">Get in touch</h2>
        <p>
          Found a bug or want a feature?{" "}
          <Link href="/contact" className="font-medium text-violet-700 hover:underline">
            Send us a message
          </Link>{" "}
          — we read everything.
        </p>
      </div>
    </div>
  );
}
