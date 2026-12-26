/**
 * Projective (homography) warp for the Perspective crop tool.
 *
 * Given 4 source corners (the user-dragged quad, in document coordinates)
 * and 4 destination corners (the output rectangle), solveHomography finds
 * the 3×3 projective transform H mapping src → dst. warpCanvasHomography
 * then inverse-maps every destination pixel through H⁻¹ with bilinear
 * sampling — a true projective warp, not an affine approximation.
 *
 * Pure math (solve/apply/invert/bilinearSample/quadOutputDims) is DOM-free
 * and unit-tested in lib/__tests__/keystone.test.ts.
 */

export interface Pt {
  x: number;
  y: number;
}

/** Solve the 3×3 homography mapping src[4] → dst[4]. Returns 9 numbers, H[8] = 1. Throws on degenerate quads. */
export function solveHomography(src: Pt[], dst: Pt[]): number[] {
  if (src.length !== 4 || dst.length !== 4) {
    throw new Error("solveHomography needs exactly 4 source and 4 destination points");
  }
  // 8×8 system A·h = b, with h = [h0..h7], h8 fixed to 1.
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: X, y: Y } = dst[i];
    A.push([-x, -y, -1, 0, 0, 0, x * X, y * X]);
    b.push(-X);
    A.push([0, 0, 0, -x, -y, -1, x * Y, y * Y]);
    b.push(-Y);
  }
  const h = solveLinear(A, b);
  return [...h, 1];
}

/** Gaussian elimination with partial pivoting for an n×n system. */
export function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) {
      throw new Error("Degenerate point configuration — homography is undefined");
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const inv = 1 / M[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] * inv;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c++) s -= M[r][c] * x[c];
    x[r] = s / M[r][r];
  }
  return x;
}

/** Apply homography H (9 numbers, row-major) to a point. */
export function applyHomography(H: number[], x: number, y: number): Pt {
  const w = H[6] * x + H[7] * y + H[8];
  const inv = 1 / (Math.abs(w) < 1e-12 ? (w < 0 ? -1e-12 : 1e-12) : w);
  return {
    x: (H[0] * x + H[1] * y + H[2]) * inv,
    y: (H[3] * x + H[4] * y + H[5]) * inv,
  };
}

/** Invert a 3×3 homography (row-major, 9 numbers). */
export function invertHomography(H: number[]): number[] {
  const [a, b, c, d, e, f, g, h, i] = H;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-12) {
    throw new Error("Homography is not invertible");
  }
  const inv = 1 / det;
  return [
    A * inv, -(b * i - c * h) * inv, (b * f - c * e) * inv,
    B * inv, (a * i - c * g) * inv, -(a * f - c * d) * inv,
    C * inv, -(a * h - b * g) * inv, (a * e - b * d) * inv,
  ];
}

/**
 * Bilinear sample of RGBA pixel data at fractional (x, y).
 * Coordinates are clamped to the image edges.
 */
export function bilinearSample(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number
): [number, number, number, number] {
  const cx = Math.min(w - 1, Math.max(0, x));
  const cy = Math.min(h - 1, Math.max(0, y));
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const fx = cx - x0;
  const fy = cy - y0;
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let c = 0; c < 4; c++) {
    const p00 = data[(y0 * w + x0) * 4 + c];
    const p10 = data[(y0 * w + x1) * 4 + c];
    const p01 = data[(y1 * w + x0) * 4 + c];
    const p11 = data[(y1 * w + x1) * 4 + c];
    out[c] = p00 * (1 - fx) * (1 - fy) + p10 * fx * (1 - fy) + p01 * (1 - fx) * fy + p11 * fx * fy;
  }
  return out;
}

/**
 * Sensible default output size for a perspective quad: average of the two
 * horizontal edges × average of the two vertical edges, clamped to 1–4000.
 * Corner order: [top-left, top-right, bottom-right, bottom-left].
 */
export function quadOutputDims(quad: Pt[]): { w: number; h: number } {
  const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  const top = dist(quad[0], quad[1]);
  const bottom = dist(quad[3], quad[2]);
  const left = dist(quad[0], quad[3]);
  const right = dist(quad[1], quad[2]);
  const clamp = (v: number) => Math.max(1, Math.min(4000, Math.round(v)));
  return { w: clamp((top + bottom) / 2), h: clamp((left + right) / 2) };
}

/** Signed area of a quad (shoelace). Negative/near-zero means degenerate. */
export function quadArea(quad: Pt[]): number {
  let s = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/* ---------------- canvas warp (editor use) ---------------- */

/**
 * Warp a canvas through homography src→dst into a fresh outW×outH canvas.
 * Each destination pixel is inverse-mapped and bilinear-sampled.
 * Destructive only in the sense that it returns a new canvas; the caller
 * swaps it into the layer and records history.
 */
export function warpCanvasHomography(
  src: HTMLCanvasElement,
  HsrcToDst: number[],
  outW: number,
  outH: number
): HTMLCanvasElement {
  const w = Math.max(1, Math.round(outW));
  const h = Math.max(1, Math.round(outH));
  const Hinv = invertHomography(HsrcToDst);
  const sctx = src.getContext("2d")!;
  const sw = src.width;
  const sh = src.height;
  const sData = sctx.getImageData(0, 0, sw, sh).data;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d")!;
  const oImg = octx.createImageData(w, h);
  const oData = oImg.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = applyHomography(Hinv, x + 0.5, y + 0.5);
      const [r, g, bl, a] = bilinearSample(sData, sw, sh, p.x - 0.5, p.y - 0.5);
      const i = (y * w + x) * 4;
      oData[i] = r;
      oData[i + 1] = g;
      oData[i + 2] = bl;
      oData[i + 3] = a;
    }
  }
  octx.putImageData(oImg, 0, 0);
  return out;
}
