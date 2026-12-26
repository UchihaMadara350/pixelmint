/**
 * Dominant-color extraction via median-cut quantization.
 * DOM-free and unit-tested; the tool feeds it downscaled canvas pixels.
 */

export interface PaletteColor {
  r: number;
  g: number;
  b: number;
  hex: string;
  /** Fraction of sampled pixels in this bucket, 0–1. */
  share: number;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const h = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

type Px = [number, number, number];

interface Bucket {
  pixels: Px[];
}

/** Largest channel range in a bucket — the split axis for median cut. */
function bucketRange(bucket: Bucket): { channel: 0 | 1 | 2; range: number } {
  let best: { channel: 0 | 1 | 2; range: number } = { channel: 0, range: -1 };
  for (const c of [0, 1, 2] as const) {
    let lo = 255, hi = 0;
    for (const p of bucket.pixels) {
      if (p[c] < lo) lo = p[c];
      if (p[c] > hi) hi = p[c];
    }
    if (hi - lo > best.range) best = { channel: c, range: hi - lo };
  }
  return best;
}

/**
 * Extract up to `count` dominant colors from RGBA pixel data.
 * Near-transparent pixels are ignored. Colors are averaged per bucket
 * and sorted by share (most dominant first).
 */
export function extractPalette(
  data: Uint8ClampedArray | number[],
  count: number
): PaletteColor[] {
  const want = Math.max(1, Math.min(16, Math.round(count) || 1));
  const pixels: Px[] = [];
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 125) continue;
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (pixels.length === 0) return [];

  const buckets: Bucket[] = [{ pixels }];
  while (buckets.length < want) {
    // Split the bucket with the widest color range (and >1 pixel).
    let splitIdx = -1;
    let splitRange = 0;
    let splitChannel: 0 | 1 | 2 = 0;
    buckets.forEach((b, i) => {
      if (b.pixels.length < 2) return;
      const { channel, range } = bucketRange(b);
      if (range > splitRange) {
        splitRange = range;
        splitIdx = i;
        splitChannel = channel;
      }
    });
    if (splitIdx < 0 || splitRange === 0) break;
    const bucket = buckets[splitIdx];
    const sorted = [...bucket.pixels].sort((a, b) => a[splitChannel] - b[splitChannel]);
    // Split at the largest value gap (within the middle 80% so neither
    // side is a sliver) rather than the pixel-count median: with a
    // skewed distribution (75% black / 25% white) a median split mixes
    // both colors into one muddy bucket.
    const lo = Math.max(1, Math.floor(sorted.length * 0.1));
    const hi = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.9));
    let mid = Math.floor(sorted.length / 2);
    let bestGap = -1;
    for (let i = lo; i <= hi; i++) {
      const gap = sorted[i][splitChannel] - sorted[i - 1][splitChannel];
      if (gap > bestGap) {
        bestGap = gap;
        mid = i;
      }
    }
    buckets.splice(
      splitIdx,
      1,
      { pixels: sorted.slice(0, mid) },
      { pixels: sorted.slice(mid) }
    );
  }

  const total = pixels.length;
  const colors = buckets
    .filter((b) => b.pixels.length > 0)
    .map((b) => {
      let r = 0, g = 0, bl = 0;
      for (const p of b.pixels) {
        r += p[0]; g += p[1]; bl += p[2];
      }
      const n = b.pixels.length;
      r = Math.round(r / n); g = Math.round(g / n); bl = Math.round(bl / n);
      return { r, g, b: bl, hex: rgbToHex(r, g, bl), share: n / total };
    })
    .sort((a, b) => b.share - a.share);

  // Merge exact duplicates (solid-color images split into identical buckets).
  const merged: PaletteColor[] = [];
  for (const c of colors) {
    const prev = merged.find((m) => m.hex === c.hex);
    if (prev) prev.share += c.share;
    else merged.push({ ...c });
  }
  return merged;
}

export function paletteToCss(colors: PaletteColor[]): string {
  const lines = colors.map((c, i) => `  --color-${i + 1}: ${c.hex};`);
  return `:root {\n${lines.join("\n")}\n}\n`;
}

export function paletteToJson(colors: PaletteColor[]): string {
  return (
    JSON.stringify(
      colors.map((c) => {
        const hsl = rgbToHsl(c.r, c.g, c.b);
        return {
          hex: c.hex,
          rgb: `rgb(${c.r}, ${c.g}, ${c.b})`,
          hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
          share: Number(c.share.toFixed(4)),
        };
      }),
      null,
      2
    ) + "\n"
  );
}
