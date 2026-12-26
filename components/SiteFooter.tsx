import Link from "next/link";
import { site } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";

export default function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-black text-white"
              >
                Px
              </span>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                {site.name}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              {site.tagline}. Crop, rotate, resize, apply filters and add text to
              your photos — everything happens in your browser.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm" aria-label="Footer">
            <Link href="/editor" className="text-slate-600 hover:text-slate-900 hover:underline">
              Photo editor
            </Link>
            <Link href="/tools" className="text-slate-600 hover:text-slate-900 hover:underline">
              All tools
            </Link>
            {TOOLS.map((t) => (
              <Link
                key={t.slug}
                href={`/tools/${t.slug}`}
                className="text-slate-600 hover:text-slate-900 hover:underline"
              >
                {t.title}
              </Link>
            ))}
            <Link href="/features" className="text-slate-600 hover:text-slate-900 hover:underline">
              Features
            </Link>
            <Link href="/about" className="text-slate-600 hover:text-slate-900 hover:underline">
              About
            </Link>
            <Link href="/privacy" className="text-slate-600 hover:text-slate-900 hover:underline">
              Privacy policy
            </Link>
            <Link href="/contact" className="text-slate-600 hover:text-slate-900 hover:underline">
              Contact
            </Link>
            <a href="https://github.com/UchihaMadara350/pixelmint" target="_blank" rel="noopener noreferrer" className="font-medium text-slate-600 hover:text-slate-900 hover:underline">
              ⭐ Star on GitHub
            </a>
          </nav>
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {site.name}. All rights reserved.</p>
          <p>
            Questions?{" "}
            <a href={`mailto:${site.contactEmail}`} className="font-medium text-violet-700 hover:underline">
              {site.contactEmail}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
