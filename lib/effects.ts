/**
 * Vignette + tilt-shift: pure math cores plus thin canvas wrappers.
 *
 * - vignetteFactor / tiltShiftMask are DOM-free and unit-tested
 *   (lib/__tests__/effects.test.ts).
 * - applyVignetteToCanvas / applyTiltShiftToCanvas are destructive
 *   canvas ops; the Effects tool keeps a pre-edit backup and pushes one
 *   history entry on Apply, exactly like the Levels tool.
 */

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Vignette darkening factor for a normalized pixel position.
 * nx, ny in 0..1; strength 0..1; feather 0..1 (0 = hard edge ring,
 * 1 = darkening starts at the image center).
 * Returns 0..1 — multiply the pixel by it. Factor is exactly 1 at the
 * center and 1-strength at the far corners.
 */
export function vignetteFactor(
  nx: number,
  ny: number,
  strength: number,
  feather: number
): number {
  const s = clamp01(strength);
  const f = clamp01(feather);
  if (s <= 0) return 1;
  const dx = (nx - 0.5) * 2;
  const dy = (ny - 0.5) * 2;
  const d = Math.sqrt(dx * dx + dy * dy) / Math.SQRT2; // 0 center → 1 corner
  // Feather 0 still darkens a tight outer ring (never a zero-width band).
  const start = Math.min(1 - f, 0.98);
  const t = smoothstep(start, 1, d);
  return 1 - s * t;
}

/**
 * Tilt-shift focus mask for a scanline.
 * y: row, h: image height, centerPct: focus-band center (0–100% of height),
 * widthPct: full band width (0–100% of height, feathered at both edges).
 * Returns 1 inside the sharp band, 0 far outside — the sharp image is
 * blended with a blurred copy by this mask.
 */
export function tiltShiftMask(
  y: number,
  h: number,
  centerPct: number,
  widthPct: number
): number {
  const center = (clamp01(centerPct / 100) * h);
  const half = Math.max(0.5, ((widthPct / 100) * h) / 2);
  const d = Math.abs(y - center);
  // Fully sharp inside half*0.5, feathered out to half*1.5.
  return 1 - smoothstep(half * 0.5, half * 1.5, d);
}

/* ---------------- canvas wrappers (editor use) ---------------- */

/** Destructively darken image edges. strength/feather are 0–100. */
export function applyVignetteToCanvas(
  canvas: HTMLCanvasElement,
  strength: number,
  feather: number
): void {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h || strength <= 0) return;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const s = strength / 100;
  const f = feather / 100;
  for (let y = 0; y < h; y++) {
    const ny = h === 1 ? 0.5 : y / (h - 1);
    for (let x = 0; x < w; x++) {
      const nx = w === 1 ? 0.5 : x / (w - 1);
      const m = vignetteFactor(nx, ny, s, f);
      const i = (y * w + x) * 4;
      d[i] = d[i] * m;
      d[i + 1] = d[i + 1] * m;
      d[i + 2] = d[i + 2] * m;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Fast separable box blur (2 passes × 3 iterations ≈ gaussian) on a canvas.
 * radius 0 returns a copy. Used by the tilt-shift out-of-focus layer.
 */
export function boxBlurCanvas(
  src: HTMLCanvasElement,
  radius: number
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const r = Math.max(0, Math.round(radius));
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const sctx = src.getContext("2d")!;
  if (r === 0) {
    out.getContext("2d")!.drawImage(src, 0, 0);
    return out;
  }
  const srcData = sctx.getImageData(0, 0, w, h).data;
  let a = new Float32Array(srcData);
  let b = new Float32Array(a.length);

  const boxPassH = (inp: Float32Array, outp: Float32Array) => {
    const div = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let acc0 = 0, acc1 = 0, acc2 = 0, acc3 = 0;
      const row = y * w;
      for (let x = -r; x <= r; x++) {
        const cx = Math.min(w - 1, Math.max(0, x)) * 4 + row * 4;
        acc0 += inp[cx]; acc1 += inp[cx + 1]; acc2 += inp[cx + 2]; acc3 += inp[cx + 3];
      }
      for (let x = 0; x < w; x++) {
        const o = (row + x) * 4;
        outp[o] = acc0 / div; outp[o + 1] = acc1 / div;
        outp[o + 2] = acc2 / div; outp[o + 3] = acc3 / div;
        const xOut = Math.min(w - 1, Math.max(0, x - r)) * 4 + row * 4;
        const xIn = Math.min(w - 1, Math.max(0, x + r + 1)) * 4 + row * 4;
        acc0 += inp[xIn] - inp[xOut]; acc1 += inp[xIn + 1] - inp[xOut + 1];
        acc2 += inp[xIn + 2] - inp[xOut + 2]; acc3 += inp[xIn + 3] - inp[xOut + 3];
      }
    }
  };

  const boxPassV = (inp: Float32Array, outp: Float32Array) => {
    const div = 2 * r + 1;
    for (let x = 0; x < w; x++) {
      let acc0 = 0, acc1 = 0, acc2 = 0, acc3 = 0;
      for (let y = -r; y <= r; y++) {
        const cy = (Math.min(h - 1, Math.max(0, y)) * w + x) * 4;
        acc0 += inp[cy]; acc1 += inp[cy + 1]; acc2 += inp[cy + 2]; acc3 += inp[cy + 3];
      }
      for (let y = 0; y < h; y++) {
        const o = (y * w + x) * 4;
        outp[o] = acc0 / div; outp[o + 1] = acc1 / div;
        outp[o + 2] = acc2 / div; outp[o + 3] = acc3 / div;
        const yOut = (Math.min(h - 1, Math.max(0, y - r)) * w + x) * 4;
        const yIn = (Math.min(h - 1, Math.max(0, y + r + 1)) * w + x) * 4;
        acc0 += inp[yIn] - inp[yOut]; acc1 += inp[yIn + 1] - inp[yOut + 1];
        acc2 += inp[yIn + 2] - inp[yOut + 2]; acc3 += inp[yIn + 3] - inp[yOut + 3];
      }
    }
  };

  for (let i = 0; i < 3; i++) {
    boxPassH(a, b);
    boxPassV(b, a);
  }
  const octx = out.getContext("2d")!;
  const outImg = octx.createImageData(w, h);
  outImg.data.set(a);
  octx.putImageData(outImg, 0, 0);
  return out;
}

/**
 * Destructive tilt-shift: the focus band stays sharp, everything outside
 * is blended toward a blurred copy. centerPct 0–100, widthPct 0–100,
 * blurPx 0–40.
 */
export function applyTiltShiftToCanvas(
  canvas: HTMLCanvasElement,
  centerPct: number,
  widthPct: number,
  blurPx: number
): void {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h || blurPx <= 0) return;
  const ctx = canvas.getContext("2d")!;
  const sharp = ctx.getImageData(0, 0, w, h);
  const blurredCanvas = boxBlurCanvas(canvas, Math.min(40, blurPx));
  const blurred = blurredCanvas.getContext("2d")!.getImageData(0, 0, w, h);
  const sd = sharp.data;
  const bd = blurred.data;
  for (let y = 0; y < h; y++) {
    const m = tiltShiftMask(y + 0.5, h, centerPct, widthPct);
    const inv = 1 - m;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      sd[i] = sd[i] * m + bd[i] * inv;
      sd[i + 1] = sd[i + 1] * m + bd[i + 1] * inv;
      sd[i + 2] = sd[i + 2] * m + bd[i + 2] * inv;
    }
  }
  ctx.putImageData(sharp, 0, 0);
}
