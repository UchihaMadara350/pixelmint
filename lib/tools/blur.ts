/**
 * Region pixelate / box-blur on raw RGBA data.
 * DOM-free and unit-tested; the tool applies these to canvas ImageData.
 */

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

function clampRegion(r: Region, width: number, height: number): Region {
  const x = Math.max(0, Math.min(width, Math.round(r.x)));
  const y = Math.max(0, Math.min(height, Math.round(r.y)));
  const w = Math.max(0, Math.min(width - x, Math.round(r.w)));
  const h = Math.max(0, Math.min(height - y, Math.round(r.h)));
  return { x, y, w, h };
}

/** Pixelate a region in place: each block becomes its average color. */
export function pixelateRegion(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  region: Region,
  blockSize: number
): void {
  const r = clampRegion(region, width, height);
  const block = Math.max(2, Math.round(blockSize));
  for (let by = r.y; by < r.y + r.h; by += block) {
    for (let bx = r.x; bx < r.x + r.w; bx += block) {
      const bw = Math.min(block, r.x + r.w - bx);
      const bh = Math.min(block, r.y + r.h - by);
      let sr = 0, sg = 0, sb = 0, sa = 0, n = 0;
      for (let y = by; y < by + bh; y++) {
        for (let x = bx; x < bx + bw; x++) {
          const i = (y * width + x) * 4;
          sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; sa += data[i + 3];
          n++;
        }
      }
      if (!n) continue;
      const ar = sr / n, ag = sg / n, ab = sb / n, aa = sa / n;
      for (let y = by; y < by + bh; y++) {
        for (let x = bx; x < bx + bw; x++) {
          const i = (y * width + x) * 4;
          data[i] = ar; data[i + 1] = ag; data[i + 2] = ab; data[i + 3] = aa;
        }
      }
    }
  }
}

/**
 * Box-blur a region in place (two passes ≈ gaussian). Reads from a copy
 * of the region so edges don't smear progressively.
 */
export function boxBlurRegion(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  region: Region,
  radius: number
): void {
  const r = clampRegion(region, width, height);
  const rad = Math.max(1, Math.round(radius));
  if (r.w === 0 || r.h === 0) return;

  for (let pass = 0; pass < 2; pass++) {
    const src = new Uint8ClampedArray(data);
    // Horizontal then vertical via integral-free sliding window per row/col.
    const tmp = new Float32Array(r.w * r.h * 4);
    for (let y = 0; y < r.h; y++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        const rowBase = ((r.y + y) * width + r.x) * 4 + c;
        for (let x = -rad; x <= rad; x++) {
          const cx = Math.max(0, Math.min(r.w - 1, x));
          sum += src[rowBase + cx * 4];
        }
        for (let x = 0; x < r.w; x++) {
          tmp[(y * r.w + x) * 4 + c] = sum / (2 * rad + 1);
          const outX = Math.max(0, Math.min(r.w - 1, x - rad));
          const inX = Math.max(0, Math.min(r.w - 1, x + rad + 1));
          sum += src[rowBase + inX * 4] - src[rowBase + outX * 4];
        }
      }
    }
    for (let x = 0; x < r.w; x++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let y = -rad; y <= rad; y++) {
          const cy = Math.max(0, Math.min(r.h - 1, y));
          sum += tmp[(cy * r.w + x) * 4 + c];
        }
        for (let y = 0; y < r.h; y++) {
          const i = ((r.y + y) * width + (r.x + x)) * 4 + c;
          data[i] = sum / (2 * rad + 1);
          const outY = Math.max(0, Math.min(r.h - 1, y - rad));
          const inY = Math.max(0, Math.min(r.h - 1, y + rad + 1));
          sum += tmp[(inY * r.w + x) * 4 + c] - tmp[(outY * r.w + x) * 4 + c];
        }
      }
    }
  }
}
