/**
 * RGB curves: pure math for the Curves adjustment tool.
 *
 * A curve is a sorted list of control points over the 0–255 input range.
 * buildCurveLUT turns a curve into a 256-entry lookup table via piecewise
 * linear interpolation; combineCurveLUTs folds the master channel through
 * the per-channel tables exactly the way Photoshop applies them:
 *   out = channelLUT[masterLUT[in]]
 *
 * Everything here is DOM-free and unit-tested (lib/__tests__/curves.test.ts).
 * The thin canvas wrapper applyCurvesToCanvas lives at the bottom for the
 * editor to use.
 */

export interface CurvePoint {
  x: number; // input 0–255
  y: number; // output 0–255
}

export type CurveChannel = "master" | "r" | "g" | "b";

export const CURVE_CHANNELS: { id: CurveChannel; label: string }[] = [
  { id: "master", label: "Master" },
  { id: "r", label: "Red" },
  { id: "g", label: "Green" },
  { id: "b", label: "Blue" },
];

/** Identity curve: out === in. */
export function identityCurve(): CurvePoint[] {
  return [
    { x: 0, y: 0 },
    { x: 255, y: 255 },
  ];
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Sort control points by x, clamp to 0–255, and drop exact duplicate x
 * values (later point wins). Guarantees the two implicit endpoints at
 * x=0 and x=255 exist so the LUT covers the whole range.
 */
export function normalizeCurvePoints(points: CurvePoint[]): CurvePoint[] {
  const byX = new Map<number, number>();
  for (const p of points) {
    const x = Math.round(clamp255(p.x));
    byX.set(x, clamp255(p.y));
  }
  const sorted = [...byX.entries()].sort((a, b) => a[0] - b[0]);
  // Guarantee coverage of the full 0–255 range by extending the nearest
  // endpoint value outward (flat extrapolation, like Photoshop).
  if (sorted.length === 0 || sorted[0][0] > 0) {
    const y0 = sorted.length ? sorted[0][1] : 0;
    sorted.unshift([0, y0]);
  }
  const last = sorted[sorted.length - 1];
  if (last[0] < 255) sorted.push([255, last[1]]);
  return sorted.map(([x, y]) => ({ x, y }));
}

/**
 * Build a 256-entry LUT from control points using piecewise linear
 * interpolation. Known anchors: identity points give lut[v] === v.
 */
export function buildCurveLUT(points: CurvePoint[]): Uint8Array {
  const pts = normalizeCurvePoints(points);
  const lut = new Uint8Array(256);
  let seg = 0;
  for (let v = 0; v < 256; v++) {
    while (seg < pts.length - 2 && v > pts[seg + 1].x) seg++;
    const p0 = pts[seg];
    const p1 = pts[seg + 1];
    const span = p1.x - p0.x;
    const t = span <= 0 ? 0 : (v - p0.x) / span;
    lut[v] = Math.round(p0.y + (p1.y - p0.y) * t);
  }
  return lut;
}

export interface ChannelLUTs {
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
}

/** Fold master through each channel: final[v] = chan[master[v]]. */
export function combineCurveLUTs(
  master: Uint8Array,
  r: Uint8Array,
  g: Uint8Array,
  b: Uint8Array
): ChannelLUTs {
  const cr = new Uint8Array(256);
  const cg = new Uint8Array(256);
  const cb = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    const m = master[v];
    cr[v] = r[m];
    cg[v] = g[m];
    cb[v] = b[m];
  }
  return { r: cr, g: cg, b: cb };
}

/** Apply precomputed LUTs to raw RGBA pixel data in place (alpha untouched). */
export function applyLUTsToPixels(
  data: Uint8ClampedArray,
  luts: ChannelLUTs
): void {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = luts.r[data[i]];
    data[i + 1] = luts.g[data[i + 1]];
    data[i + 2] = luts.b[data[i + 2]];
  }
}

/* ---------------- canvas wrapper (editor use) ---------------- */

/**
 * Destructively apply per-channel curves to a canvas. The caller is
 * responsible for history/backup (the Curves tool keeps a pre-edit copy,
 * exactly like the Levels tool).
 */
export function applyCurvesToCanvas(
  canvas: HTMLCanvasElement,
  points: Record<CurveChannel, CurvePoint[]>
): void {
  const luts = combineCurveLUTs(
    buildCurveLUT(points.master),
    buildCurveLUT(points.r),
    buildCurveLUT(points.g),
    buildCurveLUT(points.b)
  );
  const ctx = canvas.getContext("2d")!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  applyLUTsToPixels(img.data, luts);
  ctx.putImageData(img, 0, 0);
}
