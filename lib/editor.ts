/**
 * Shared editor logic: adjustment model, filter presets, and the
 * ctx.filter string builder. Used by both the live preview and the export
 * path so the downloaded image always matches what you see.
 */

export interface Adjustments {
  brightness: number; // 0–200 (%), default 100
  contrast: number; // 0–200 (%), default 100
  saturation: number; // 0–200 (%), default 100
  grayscale: number; // 0–100 (%), default 0
  sepia: number; // 0–100 (%), default 0
  blur: number; // 0–10 (px), default 0
  hueRotate: number; // 0–360 (deg), default 0
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  hueRotate: 0,
};

/** Builds the canvas ctx.filter string. "none"-equivalent when defaults. */
export function filterString(a: Adjustments): string {
  return (
    `brightness(${a.brightness}%) ` +
    `contrast(${a.contrast}%) ` +
    `saturate(${a.saturation}%) ` +
    `grayscale(${a.grayscale}%) ` +
    `sepia(${a.sepia}%) ` +
    `blur(${a.blur}px) ` +
    `hue-rotate(${a.hueRotate}deg)`
  );
}

export interface FilterPreset {
  name: string;
  description: string;
  adjustments: Adjustments;
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    name: "Normal",
    description: "No changes",
    adjustments: { ...DEFAULT_ADJUSTMENTS },
  },
  {
    name: "Vintage",
    description: "Faded, warm retro look",
    adjustments: {
      ...DEFAULT_ADJUSTMENTS,
      brightness: 104,
      contrast: 88,
      saturation: 72,
      sepia: 48,
    },
  },
  {
    name: "B&W",
    description: "Classic black and white",
    adjustments: {
      ...DEFAULT_ADJUSTMENTS,
      contrast: 112,
      grayscale: 100,
    },
  },
  {
    name: "Warm",
    description: "Golden-hour glow",
    adjustments: {
      ...DEFAULT_ADJUSTMENTS,
      brightness: 103,
      saturation: 128,
      sepia: 28,
    },
  },
  {
    name: "Cold",
    description: "Cool, crisp tones",
    adjustments: {
      ...DEFAULT_ADJUSTMENTS,
      brightness: 102,
      contrast: 106,
      saturation: 78,
      hueRotate: 12,
    },
  },
  {
    name: "Vivid",
    description: "Punchy colors",
    adjustments: {
      ...DEFAULT_ADJUSTMENTS,
      contrast: 114,
      saturation: 158,
    },
  },
];

export interface AdjustControl {
  key: keyof Adjustments;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}

export const ADJUST_CONTROLS: AdjustControl[] = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, step: 1, unit: "%" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, step: 1, unit: "%" },
  { key: "saturation", label: "Saturation", min: 0, max: 200, step: 1, unit: "%" },
  { key: "grayscale", label: "Grayscale", min: 0, max: 100, step: 1, unit: "%" },
  { key: "sepia", label: "Sepia", min: 0, max: 100, step: 1, unit: "%" },
  { key: "blur", label: "Blur", min: 0, max: 10, step: 0.5, unit: "px" },
  { key: "hueRotate", label: "Hue rotate", min: 0, max: 360, step: 1, unit: "°" },
];

/** Normalize a possibly-negative drag rect and clamp it inside the canvas. */
export function normalizeRect(
  x: number,
  y: number,
  w: number,
  h: number,
  maxW: number,
  maxH: number
): { x: number; y: number; w: number; h: number } {
  let nx = w < 0 ? x + w : x;
  let ny = h < 0 ? y + h : y;
  let nw = Math.abs(w);
  let nh = Math.abs(h);
  nx = Math.max(0, Math.min(nx, maxW));
  ny = Math.max(0, Math.min(ny, maxH));
  nw = Math.max(0, Math.min(nw, maxW - nx));
  nh = Math.max(0, Math.min(nh, maxH - ny));
  return { x: Math.round(nx), y: Math.round(ny), w: Math.round(nw), h: Math.round(nh) };
}

/** Constrain a drag rect to an aspect ratio (w/h). Preserves drag direction. */
export function applyAspect(
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number
): { w: number; h: number } {
  const sw = w < 0 ? -1 : 1;
  const sh = h < 0 ? -1 : 1;
  const aw = Math.abs(w);
  const ah = Math.abs(h);
  if (ah < 1) return { w, h };
  let nw = aw;
  let nh = ah;
  if (aw / ah > ratio) {
    nw = ah * ratio;
  } else {
    nh = aw / ratio;
  }
  return { w: sw * nw, h: sh * nh };
}

/** Trigger a download of a blob with the given filename. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
