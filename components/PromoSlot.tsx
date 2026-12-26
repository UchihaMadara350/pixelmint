"use client";

import { PROMOS, pickPromo } from "@/lib/promos";

interface PromoSlotProps {
  /** Placement key — drives the deterministic daily promo rotation. */
  slot: string;
  className?: string;
}

/**
 * First-party promo card for visitors running an ad blocker.
 * Pure CSS/Tailwind, no images, no external requests — blockers can't
 * distinguish it from page content.
 *
 * IMPORTANT: class names/ids must never contain "ad", "ads", "advert",
 * "banner" or "sponsor" — cosmetic filters nuke those selectors.
 * The visible "Sponsored" micro-label is plain text (required disclosure).
 *
 * Fixed light appearance so it reads well on both light pages and the
 * dark editor UI.
 */
export default function PromoSlot({ slot, className = "" }: PromoSlotProps) {
  if (PROMOS.length === 0) return null;
  const promo = pickPromo(slot);
  const external = /^https?:\/\//.test(promo.href);

  return (
    <aside
      role="complementary"
      aria-label="Sponsored content"
      className={`pm-card mx-auto w-full max-w-[336px] rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}
    >
      <p className="pm-label text-[10px] font-semibold uppercase tracking-widest text-slate-400">
        Sponsored
      </p>
      <h3 className="pm-title mt-1 text-lg font-bold text-slate-900">
        {promo.title}
      </h3>
      <p className="pm-blurb mt-1 text-sm leading-snug text-slate-600">
        {promo.blurb}
      </p>
      <a
        href={promo.href}
        target={external ? "_blank" : undefined}
        rel={external ? "sponsored noopener" : undefined}
        className="pm-cta mt-4 inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
        style={{ backgroundColor: promo.accent }}
      >
        {promo.cta}
      </a>
    </aside>
  );
}
