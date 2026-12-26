/** Avatar crop geometry. DOM-free and unit-tested. */

export type AvatarShape = "circle" | "rounded" | "square";

/** Scale so the image covers a square viewport (CSS object-fit: cover). */
export function coverScale(imgW: number, imgH: number, view: number): number {
  return Math.max(view / imgW, view / imgH);
}

/**
 * Clamp pan offsets (image top-left relative to viewport) so the image
 * always covers the square viewport — no empty gaps.
 */
export function clampPan(
  panX: number,
  panY: number,
  imgW: number,
  imgH: number,
  view: number,
  zoom: number
): { x: number; y: number } {
  const scale = coverScale(imgW, imgH, view) * Math.max(1, zoom);
  const drawnW = imgW * scale;
  const drawnH = imgH * scale;
  return {
    x: Math.max(view - drawnW, Math.min(0, panX)),
    y: Math.max(view - drawnH, Math.min(0, panY)),
  };
}

/** Corner radius in px for a shape at a given output size. */
export function cornerRadius(shape: AvatarShape, size: number, roundedPct: number): number {
  if (shape === "circle") return size / 2;
  if (shape === "square") return 0;
  const pct = Math.max(0, Math.min(50, roundedPct));
  return (size * pct) / 100;
}

/** Source rect of the image that maps onto the square viewport. */
export function sourceRect(
  panX: number,
  panY: number,
  imgW: number,
  imgH: number,
  view: number,
  zoom: number
): { sx: number; sy: number; size: number } {
  const scale = coverScale(imgW, imgH, view) * Math.max(1, zoom);
  return { sx: -panX / scale + 0, sy: -panY / scale + 0, size: view / scale };
}
