import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact — PixelMint",
  description:
    "Contact PixelMint: report a bug, request a feature, or send feedback about the free online photo editor.",
  alternates: { canonical: `${site.url}/contact` },
};

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Contact us
      </h1>
      <p className="mt-3 leading-relaxed text-slate-600">
        Found a bug, want a new editing feature, or have feedback? Send us a
        message — it opens your email app with the details filled in.
      </p>
      <ContactForm />
    </div>
  );
}
