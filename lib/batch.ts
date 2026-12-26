/**
 * Batch resize math for the Batch tool.
 *
 * calcResizeDimensions is DOM-free and unit-tested
 * (lib/__tests__/batch.test.ts); drawResized is the thin canvas wrapper
 * the tool uses to render each queued image.
 */

export type BatchResizeMode = "percent" | "maxdim" | "exact";

export interface BatchResizeOptions {
  mode: BatchResizeMode;
  /** 1–400 for percent mode. */
  percent: number;
  /** longest-side cap for maxdim mode. */
  maxDim: number;
  /** target size for exact mode. */
  exactW: number;
  exactH: number;
  /** keep aspect ratio in exact mode (default true). */
  lockAspect: boolean;
}

export const DEFAULT_BATCH_OPTIONS: BatchResizeOptions = {
  mode: "percent",
  percent: 50,
  maxDim: 1920,
  exactW: 1920,
  exactH: 1080,
  lockAspect: true,
};

const MIN_DIM = 1;
const MAX_DIM = 8000;

function clampDim(v: number): number {
  if (!Number.isFinite(v)) return MIN_DIM;
  return Math.max(MIN_DIM, Math.min(MAX_DIM, Math.round(v)));
}

/**
 * Compute output dimensions for a source image under the given options.
 * Percent and maxdim always preserve aspect ratio; exact mode preserves it
 * too when lockAspect is on (fit-inside), otherwise uses the exact size.
 */
export function calcResizeDimensions(
  origW: number,
  origH: number,
  opts: BatchResizeOptions
): { w: number; h: number } {
  const w0 = Math.max(1, Math.round(origW));
  const h0 = Math.max(1, Math.round(origH));
  if (opts.mode === "percent") {
    const p = Math.min(400, Math.max(1, opts.percent)) / 100;
    return { w: clampDim(w0 * p), h: clampDim(h0 * p) };
  }
  if (opts.mode === "maxdim") {
    const cap = Math.max(1, Math.round(opts.maxDim));
    const longest = Math.max(w0, h0);
    if (longest <= cap) return { w: clampDim(w0), h: clampDim(h0) };
    const s = cap / longest;
    return { w: clampDim(w0 * s), h: clampDim(h0 * s) };
  }
  // exact
  const ew = Math.max(1, Math.round(opts.exactW));
  const eh = Math.max(1, Math.round(opts.exactH));
  if (!opts.lockAspect) return { w: clampDim(ew), h: clampDim(eh) };
  const s = Math.min(ew / w0, eh / h0);
  return { w: clampDim(w0 * s), h: clampDim(h0 * s) };
}

/** Render an image source into a fresh canvas at the target size. */
export function drawResized(
  img: CanvasImageSource,
  w: number,
  h: number
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
