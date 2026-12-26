/**
 * Layer model for the PixelMint editor.
 *
 * Every image layer owns a full-document-sized offscreen canvas (invariant:
 * layer.canvas is always exactly docW x docH). Text and shape layers are
 * vector data rendered at composite time. The main canvas composites layers
 * bottom -> top honoring visible / opacity / blend mode, with per-layer
 * adjustments applied via ctx.filter at draw time.
 */

import { filterString, type Adjustments } from "./editor";

export type BlendMode =
  | "source-over"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "difference";

export const BLEND_MODES: { label: string; value: BlendMode }[] = [
  { label: "Normal", value: "source-over" },
  { label: "Multiply", value: "multiply" },
  { label: "Screen", value: "screen" },
  { label: "Overlay", value: "overlay" },
  { label: "Darken", value: "darken" },
  { label: "Lighten", value: "lighten" },
  { label: "Difference", value: "difference" },
];

export type LayerType = "image" | "text" | "shape";
export type ShapeKind = "rect" | "ellipse" | "line";

interface LayerBase {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  opacity: number; // 0-100
  blendMode: BlendMode;
  x: number; // draw offset within the document
  y: number;
}

export interface ImageLayer extends LayerBase {
  type: "image";
  canvas: HTMLCanvasElement;
  adjustments: Adjustments;
}

export interface TextLayer extends LayerBase {
  type: "text";
  content: string;
  font: string;
  size: number;
  color: string;
}

export interface ShapeLayer extends LayerBase {
  type: "shape";
  kind: ShapeKind;
  fill: string;
  w: number;
  h: number;
  strokeWidth: number;
}

export type Layer = ImageLayer | TextLayer | ShapeLayer;

let idCounter = 0;
export function newLayerId(): string {
  idCounter += 1;
  return `layer-${Date.now().toString(36)}-${idCounter}`;
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function copyCanvas(c: HTMLCanvasElement): HTMLCanvasElement {
  const n = makeCanvas(c.width, c.height);
  n.getContext("2d")!.drawImage(c, 0, 0);
  return n;
}

/* ---------------- drawing ---------------- */

/** Draw a single layer onto ctx at its natural size/position. */
export function drawLayer(ctx: CanvasRenderingContext2D, layer: Layer): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity / 100));
  ctx.globalCompositeOperation = layer.blendMode;
  if (layer.type === "image") {
    ctx.filter = filterString(layer.adjustments);
    ctx.drawImage(layer.canvas, Math.round(layer.x), Math.round(layer.y));
    ctx.filter = "none";
  } else if (layer.type === "text") {
    if (layer.content) {
      ctx.font = `${layer.size}px ${layer.font}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = layer.color;
      ctx.fillText(layer.content, layer.x, layer.y);
    }
  } else {
    ctx.fillStyle = layer.fill;
    ctx.strokeStyle = layer.fill;
    const { x, y, w, h } = layer;
    if (layer.kind === "rect") {
      ctx.fillRect(x, y, w, h);
    } else if (layer.kind === "ellipse") {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = Math.max(1, layer.strokeWidth);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Composite all visible layers bottom -> top onto ctx (ctx sized to doc). */
export function compositeLayers(
  ctx: CanvasRenderingContext2D,
  layers: Layer[]
): void {
  ctx.save();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const layer of layers) {
    if (layer.visible) drawLayer(ctx, layer);
  }
  ctx.restore();
}

/* ---------------- bounds & hit testing ---------------- */

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function measureTextWidth(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer
): number {
  ctx.save();
  ctx.font = `${layer.size}px ${layer.font}`;
  const w = ctx.measureText(layer.content || " ").width;
  ctx.restore();
  return w;
}

export function layerBounds(
  layer: Layer,
  measureCtx?: CanvasRenderingContext2D
): Bounds {
  if (layer.type === "image") {
    return { x: layer.x, y: layer.y, w: layer.canvas.width, h: layer.canvas.height };
  }
  if (layer.type === "text") {
    const w = measureCtx
      ? measureTextWidth(measureCtx, layer)
      : layer.size * Math.max(1, layer.content.length) * 0.6;
    const pad = Math.max(6, layer.size * 0.2);
    return { x: layer.x - pad, y: layer.y - layer.size - pad, w: w + pad * 2, h: layer.size + pad * 2 };
  }
  const nx = Math.min(layer.x, layer.x + layer.w);
  const ny = Math.min(layer.y, layer.y + layer.h);
  const pad = layer.kind === "line" ? Math.max(8, layer.strokeWidth) : 4;
  return {
    x: nx - pad,
    y: ny - pad,
    w: Math.abs(layer.w) + pad * 2,
    h: Math.abs(layer.h) + pad * 2,
  };
}

/** Top-most visible layer under (px, py), or null. */
export function hitTest(
  layers: Layer[],
  px: number,
  py: number,
  measureCtx: CanvasRenderingContext2D
): Layer | null {
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    if (!layer.visible) continue;
    if (layer.type === "image") {
      const lx = Math.floor(px - layer.x);
      const ly = Math.floor(py - layer.y);
      if (lx < 0 || ly < 0 || lx >= layer.canvas.width || ly >= layer.canvas.height)
        continue;
      const alpha = layer.canvas
        .getContext("2d")!
        .getImageData(lx, ly, 1, 1).data[3];
      if (alpha > 8) return layer;
      continue;
    }
    const b = layerBounds(layer, measureCtx);
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return layer;
  }
  return null;
}

/* ---------------- document transforms ---------------- */

/** Rotate every layer 90° clockwise. docW/docH are the CURRENT doc dims. */
export function rotateLayers90CW(layers: Layer[], docW: number, docH: number): void {
  void docW;
  for (const layer of layers) {
    if (layer.type === "image") {
      const tmp = makeCanvas(docH, docW);
      const tctx = tmp.getContext("2d")!;
      tctx.translate(tmp.width / 2, tmp.height / 2);
      tctx.rotate(Math.PI / 2);
      tctx.drawImage(layer.canvas, -layer.canvas.width / 2, -layer.canvas.height / 2);
      layer.canvas = tmp;
      // Full-doc canvas: draw origin (x,y) -> (-y, x)
      const nx = -layer.y;
      layer.y = layer.x;
      layer.x = nx;
    } else if (layer.type === "text") {
      const nx = docH - layer.y;
      layer.y = layer.x;
      layer.x = nx;
    } else {
      mapShape(layer, (px, py) => ({ x: docH - py, y: px }));
    }
  }
}

/**
 * Map a shape's two defining corners through fn. Rects/ellipses are
 * renormalized to positive w/h; lines keep signed deltas.
 */
function mapShape(
  layer: ShapeLayer,
  fn: (px: number, py: number) => { x: number; y: number }
): void {
  const p1 = fn(layer.x, layer.y);
  const p2 = fn(layer.x + layer.w, layer.y + layer.h);
  if (layer.kind === "line") {
    layer.x = p1.x;
    layer.y = p1.y;
    layer.w = p2.x - p1.x;
    layer.h = p2.y - p1.y;
  } else {
    layer.x = Math.min(p1.x, p2.x);
    layer.y = Math.min(p1.y, p2.y);
    layer.w = Math.abs(p2.x - p1.x);
    layer.h = Math.abs(p2.y - p1.y);
  }
}

/** Rotate 90° counter-clockwise = 3x CW. */
export function rotateLayers90CCW(layers: Layer[], docW: number, docH: number): void {
  let w = docW;
  let h = docH;
  for (let i = 0; i < 3; i++) {
    rotateLayers90CW(layers, w, h);
    const t = w;
    w = h;
    h = t;
  }
}

export function flipLayersH(layers: Layer[], docW: number): void {
  for (const layer of layers) {
    if (layer.type === "image") {
      const tmp = makeCanvas(layer.canvas.width, layer.canvas.height);
      const tctx = tmp.getContext("2d")!;
      tctx.translate(layer.canvas.width, 0);
      tctx.scale(-1, 1);
      tctx.drawImage(layer.canvas, 0, 0);
      layer.canvas = tmp;
      layer.x = -layer.x; // full-doc canvas: X = W - x - Wc
    } else if (layer.type === "text") {
      layer.x = docW - layer.x;
    } else {
      mapShape(layer, (px, py) => ({ x: docW - px, y: py }));
    }
  }
}

export function flipLayersV(layers: Layer[], docH: number): void {
  for (const layer of layers) {
    if (layer.type === "image") {
      const tmp = makeCanvas(layer.canvas.width, layer.canvas.height);
      const tctx = tmp.getContext("2d")!;
      tctx.translate(0, layer.canvas.height);
      tctx.scale(1, -1);
      tctx.drawImage(layer.canvas, 0, 0);
      layer.canvas = tmp;
      layer.y = -layer.y;
    } else if (layer.type === "text") {
      layer.y = docH - layer.y;
    } else {
      mapShape(layer, (px, py) => ({ x: px, y: docH - py }));
    }
  }
}

/** Crop every layer to rect r (doc coords). Returns new doc dims. */
export function cropLayers(
  layers: Layer[],
  r: { x: number; y: number; w: number; h: number }
): { w: number; h: number } {
  for (const layer of layers) {
    if (layer.type === "image") {
      const tmp = makeCanvas(r.w, r.h);
      tmp.getContext("2d")!.drawImage(layer.canvas, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
      layer.canvas = tmp;
      layer.x -= r.x;
      layer.y -= r.y;
    } else {
      layer.x -= r.x;
      layer.y -= r.y;
    }
  }
  return { w: r.w, h: r.h };
}

/** Resize the document; resamples image layers, scales vector layers. */
export function resizeLayers(
  layers: Layer[],
  oldW: number,
  oldH: number,
  newW: number,
  newH: number
): void {
  const sx = newW / oldW;
  const sy = newH / oldH;
  for (const layer of layers) {
    if (layer.type === "image") {
      const tmp = makeCanvas(newW, newH);
      const tctx = tmp.getContext("2d")!;
      tctx.imageSmoothingQuality = "high";
      tctx.drawImage(layer.canvas, 0, 0, newW, newH);
      layer.canvas = tmp;
      layer.x *= sx;
      layer.y *= sy;
    } else if (layer.type === "text") {
      layer.x *= sx;
      layer.y *= sy;
      layer.size = Math.max(4, layer.size * sx);
    } else {
      layer.x *= sx;
      layer.y *= sy;
      layer.w *= sx;
      layer.h *= sy;
      layer.strokeWidth = Math.max(1, layer.strokeWidth * sx);
    }
  }
}

/* ---------------- levels ---------------- */

/**
 * Photoshop-style levels: shadows-in (0-255), midtone gamma, highlights-in.
 * out = 255 * clamp((v - sh) / (hi - sh))^ (1/gamma)
 */
export function applyLevels(
  canvas: HTMLCanvasElement,
  shadows: number,
  gamma: number,
  highlights: number
): void {
  const ctx = canvas.getContext("2d")!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const hi = Math.max(shadows + 1, highlights);
  const range = hi - shadows;
  const invGamma = 1 / Math.max(0.05, gamma);
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    let t = (v - shadows) / range;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    lut[v] = Math.round(255 * Math.pow(t, invGamma));
  }
  for (let i = 0; i < d.length; i += 4) {
    d[i] = lut[d[i]];
    d[i + 1] = lut[d[i + 1]];
    d[i + 2] = lut[d[i + 2]];
  }
  ctx.putImageData(img, 0, 0);
}

/* ---------------- history serialization ---------------- */

export interface SerializedLayer {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  x: number;
  y: number;
  dataUrl?: string; // image layers
  adjustments?: Adjustments; // image layers
  content?: string;
  font?: string;
  size?: number;
  color?: string;
  kind?: ShapeKind;
  fill?: string;
  w?: number;
  h?: number;
  strokeWidth?: number;
}

export function serializeLayers(layers: Layer[]): SerializedLayer[] {
  return layers.map((l) => {
    const base = {
      id: l.id,
      name: l.name,
      type: l.type,
      visible: l.visible,
      opacity: l.opacity,
      blendMode: l.blendMode,
      x: l.x,
      y: l.y,
    };
    if (l.type === "image") {
      return {
        ...base,
        dataUrl: l.canvas.toDataURL("image/png"),
        adjustments: { ...l.adjustments },
      };
    }
    if (l.type === "text") {
      return { ...base, content: l.content, font: l.font, size: l.size, color: l.color };
    }
    return {
      ...base,
      kind: l.kind,
      fill: l.fill,
      w: l.w,
      h: l.h,
      strokeWidth: l.strokeWidth,
    };
  });
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("failed to decode layer image"));
    img.src = url;
  });
}

export async function deserializeLayers(s: SerializedLayer[]): Promise<Layer[]> {
  const out: Layer[] = [];
  for (const sl of s) {
    if (sl.type === "image") {
      const img = await loadImageElement(sl.dataUrl || "");
      const canvas = makeCanvas(img.width, img.height);
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      out.push({
        id: sl.id,
        name: sl.name,
        type: "image",
        visible: sl.visible,
        opacity: sl.opacity,
        blendMode: sl.blendMode,
        x: sl.x,
        y: sl.y,
        canvas,
        adjustments: { ...(sl.adjustments as Adjustments) },
      });
    } else if (sl.type === "text") {
      out.push({
        id: sl.id,
        name: sl.name,
        type: "text",
        visible: sl.visible,
        opacity: sl.opacity,
        blendMode: sl.blendMode,
        x: sl.x,
        y: sl.y,
        content: sl.content || "",
        font: sl.font || "Arial, sans-serif",
        size: sl.size || 48,
        color: sl.color || "#ffffff",
      });
    } else {
      out.push({
        id: sl.id,
        name: sl.name,
        type: "shape",
        visible: sl.visible,
        opacity: sl.opacity,
        blendMode: sl.blendMode,
        x: sl.x,
        y: sl.y,
        kind: sl.kind || "rect",
        fill: sl.fill || "#a78bfa",
        w: sl.w ?? 200,
        h: sl.h ?? 120,
        strokeWidth: sl.strokeWidth ?? 8,
      });
    }
  }
  return out;
}

/** Deep-clone a layer (for duplicate). */
export function cloneLayer(layer: Layer): Layer {
  if (layer.type === "image") {
    return {
      ...layer,
      id: newLayerId(),
      name: `${layer.name} copy`,
      canvas: copyCanvas(layer.canvas),
      adjustments: { ...layer.adjustments },
    };
  }
  if (layer.type === "text") {
    return { ...layer, id: newLayerId(), name: `${layer.name} copy` };
  }
  return { ...layer, id: newLayerId(), name: `${layer.name} copy` };
}

/* ---------------- thumbnails ---------------- */

/** Paint a small preview of a layer into a tw x th canvas context. */
export function drawLayerThumb(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  tw: number,
  th: number
): void {
  ctx.clearRect(0, 0, tw, th);
  const b = layerBounds(layer, ctx);
  const bw = Math.max(1, b.w);
  const bh = Math.max(1, b.h);
  const s = Math.min(tw / bw, th / bh);
  const ox = (tw - bw * s) / 2 - b.x * s;
  const oy = (th - bh * s) / 2 - b.y * s;
  ctx.save();
  ctx.setTransform(s, 0, 0, s, ox, oy);
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity / 100));
  if (layer.type === "image") {
    ctx.drawImage(layer.canvas, Math.round(layer.x), Math.round(layer.y));
  } else if (layer.type === "text") {
    if (layer.content) {
      ctx.font = `${layer.size}px ${layer.font}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = layer.color;
      ctx.fillText(layer.content, layer.x, layer.y);
    }
  } else {
    ctx.fillStyle = layer.fill;
    ctx.strokeStyle = layer.fill;
    if (layer.kind === "rect") ctx.fillRect(layer.x, layer.y, layer.w, layer.h);
    else if (layer.kind === "ellipse") {
      ctx.beginPath();
      ctx.ellipse(
        layer.x + layer.w / 2,
        layer.y + layer.h / 2,
        Math.abs(layer.w) / 2,
        Math.abs(layer.h) / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      ctx.lineWidth = Math.max(1, layer.strokeWidth);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(layer.x, layer.y);
      ctx.lineTo(layer.x + layer.w, layer.y + layer.h);
      ctx.stroke();
    }
  }
  ctx.restore();
}
