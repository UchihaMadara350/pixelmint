"use client";

import AdSlot from "@/components/AdSlot";
import PromoSlot from "@/components/PromoSlot";
import { useAdBlock } from "@/lib/useAdBlock";

interface SmartAdProps {
  /** Placement key — shared by both the AdSense unit and the promo card. */
  slot: string;
}

/**
 * Adblock-aware ad placement:
 * - No ad blocker  → real AdSense unit (max revenue).
 * - Ad blocker      → tasteful first-party promo card served from our
 *                     own domain (blockers can't block it).
 *
 * Same placements as before — no popups, interstitials or sticky bars.
 */
export default function SmartAd({ slot }: SmartAdProps) {
  const blocked = useAdBlock();

  if (blocked === true) {
    return <PromoSlot slot={slot} />;
  }
  return <AdSlot slotId={slot} />;
}
