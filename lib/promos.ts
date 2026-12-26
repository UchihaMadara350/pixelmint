/**
 * First-party promo cards shown to visitors with an ad blocker.
 * Served from our own domain with neutral class names, so ad blockers
 * can't tell them apart from regular page content.
 */
export interface Promo {
  id: string;
  title: string;
  blurb: string;
  cta: string;
  href: string;
  /** Accent color for the CTA button. */
  accent: string;
}

export const PROMOS: Promo[] = [
  {
    id: "toolmint",
    title: "ToolMint — 16 free online tools",
    blurb: "Calculators, converters & generators. Free forever.",
    cta: "Browse tools",
    href: "https://toolmint-tools.vercel.app",
    accent: "#10b981",
  },
  {
    id: "pdfmint",
    title: "PDFMint — free PDF tools",
    blurb: "Merge, split & compress PDFs right in your browser. No uploads.",
    cta: "Try PDFMint",
    href: "https://pdfmint-tools.vercel.app",
    accent: "#0ea5e9",
  },
  {
    id: "pixelmint",
    title: "PixelMint — free photo editor",
    blurb: "Crop, filters & adjustments in your browser. Free forever.",
    cta: "More features",
    href: "https://pixelmint-tools.vercel.app",
    accent: "#8b5cf6",
  },
  {
    id: "advertise",
    title: "Your brand here",
    blurb: "Reach thousands of creators every day. One tasteful slot, no popups.",
    cta: "Contact us",
    href: "mailto:rishibapna07@gmail.com",
    accent: "#f59e0b",
  },
  {
    id: "whitelist",
    title: "Support free tools",
    blurb: "PixelMint is free forever. Whitelisting us in your adblocker keeps it that way.",
    cta: "Learn more",
    href: "/about",
    accent: "#64748b",
  },
];

/**
 * Deterministic daily rotation: the same slot shows the same promo
 * all day, then rotates the next day. Spreads impressions evenly
 * across promos without any tracking.
 */
export function pickPromo(slotId: string): Promo {
  const now = new Date();
  const day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const key = `${slotId}:${day}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return PROMOS[hash % PROMOS.length];
}
