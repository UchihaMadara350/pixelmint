"use client";

import { useEffect, useState } from "react";

/**
 * Detects ad blockers with a classic "bait" element: a div carrying
 * well-known ad CSS class names. Blockers hide or remove it via cosmetic
 * filtering; if the bait has no layout box, a blocker is active.
 *
 * Returns null while detecting, then true/false exactly once.
 */
export function useAdBlock(): boolean | null {
  const [blocked, setBlocked] = useState<boolean | null>(null);

  useEffect(() => {
    const bait = document.createElement("div");
    bait.className = "adsbox ad-placement pub_300x250 textads banner_ad";
    bait.setAttribute("aria-hidden", "true");
    bait.style.position = "absolute";
    bait.style.left = "-9999px";
    bait.style.top = "0";
    bait.style.width = "300px";
    bait.style.height = "250px";
    document.body.appendChild(bait);

    const timer = window.setTimeout(() => {
      const isBlocked =
        !bait || bait.offsetParent === null || bait.offsetHeight === 0;
      setBlocked(isBlocked);
      bait.remove();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      bait.remove();
    };
  }, []);

  return blocked;
}
