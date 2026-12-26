"use client";

import { useEffect, useRef, useState } from "react";
import Dropzone from "@/components/editor/Dropzone";
import {
  ADJUST_CONTROLS,
  DEFAULT_ADJUSTMENTS,
  FILTER_PRESETS,
  applyAspect,
  downloadBlob,
  normalizeRect,
  type Adjustments,
} from "@/lib/editor";
import {
  applyCurvesToCanvas,
  identityCurve,
  type CurveChannel,
  type CurvePoint,
} from "@/lib/curves";
import {
  applyTiltShiftToCanvas,
  applyVignetteToCanvas,
} from "@/lib/effects";
import {
  applyHomography,
  quadArea,
  quadOutputDims,
  solveHomography,
  warpCanvasHomography,
  type Pt,
} from "@/lib/keystone";
import {
  calcResizeDimensions,
  drawResized,
  type BatchResizeMode,
  type BatchResizeOptions,
} from "@/lib/batch";
import {
  BLEND_MODES,
  applyLevels,
  cloneLayer,
  compositeLayers,
  copyCanvas,
  cropLayers,
  deserializeLayers,
  drawLayer,
  drawLayerThumb,
  flipLayersH,
  flipLayersV,
  hitTest,
  layerBounds,
  makeCanvas,
  newLayerId,
  resizeLayers,
  rotateLayers90CCW,
  rotateLayers90CW,
  serializeLayers,
  type ImageLayer,
  type Layer,
  type SerializedLayer,
  type ShapeKind,
  type TextLayer,
} from "@/lib/layers";

type ToolId =
  | "move"
  | "brush"
  | "eraser"
  | "clone"
  | "text"
  | "crop"
  | "perspective"
  | "adjust"
  | "filters"
  | "effects"
  | "levels"
  | "curves"
  | "rotate"
  | "resize"
  | "batch"
  | "export";

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BatchItem {
  id: string;
  name: string;
  url: string;
  img: HTMLImageElement;
  w: number;
  h: number;
}

const freshCurveSet = (): Record<CurveChannel, CurvePoint[]> => ({
  master: identityCurve(),
  r: identityCurve(),
  g: identityCurve(),
  b: identityCurve(),
});

const MAX_DIM = 2048; // downscale on load to keep memory sane
const HISTORY_CAP = 15;

const ASPECTS: { label: string; ratio: number | null }[] = [
  { label: "Free", ratio: null },
  { label: "1:1", ratio: 1 },
  { label: "4:3", ratio: 4 / 3 },
  { label: "3:4", ratio: 3 / 4 },
  { label: "16:9", ratio: 16 / 9 },
  { label: "9:16", ratio: 9 / 16 },
];

const FONTS = [
  { label: "Sans", value: "Arial, Helvetica, sans-serif" },
  { label: "Serif", value: "Georgia, 'Times New Roman', serif" },
  { label: "Mono", value: "'Courier New', Courier, monospace" },
  { label: "Handwriting", value: "'Comic Sans MS', 'Chalkboard SE', cursive" },
];

const TOOLS: { id: ToolId; label: string }[] = [
  { id: "move", label: "Move" },
  { id: "brush", label: "Brush" },
  { id: "eraser", label: "Eraser" },
  { id: "clone", label: "Clone" },
  { id: "text", label: "Text" },
  { id: "crop", label: "Crop" },
  { id: "perspective", label: "Perspective" },
  { id: "adjust", label: "Adjust" },
  { id: "filters", label: "Filters" },
  { id: "effects", label: "Effects" },
  { id: "levels", label: "Levels" },
  { id: "curves", label: "Curves" },
  { id: "rotate", label: "Rotate" },
  { id: "resize", label: "Resize" },
  { id: "batch", label: "Batch" },
  { id: "export", label: "Export" },
];

function SliderRow({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  onCommit?: () => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-xs font-medium text-zinc-300">
        {label}
        <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-200">
          {display}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onTouchEnd={onCommit}
        onBlur={onCommit}
        className="w-full accent-violet-500"
        aria-label={label}
      />
    </label>
  );
}

/** Small live thumbnail of a layer for the layers panel. */
function LayerThumb({ layer, version }: { layer: Layer; version: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    drawLayerThumb(c.getContext("2d")!, layer, c.width, c.height);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  return (
    <canvas
      ref={ref}
      width={56}
      height={40}
      className="h-10 w-14 shrink-0 rounded-md bg-black/60"
      aria-hidden
    />
  );
}

const CURVE_SIZE = 256;

/**
 * Draggable RGB curve editor. Points are in 0–255 space; the SVG y-axis is
 * flipped (0 at bottom). Click the line to add a point, drag to move,
 * double-click a middle point to remove it. Endpoints stay pinned at
 * x=0 / x=255 (only their height is draggable).
 */
function CurveEditor({
  points,
  channel,
  onChange,
}: {
  points: CurvePoint[];
  channel: CurveChannel;
  onChange: (pts: CurvePoint[]) => void;
}) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const sorted = [...points].sort((a, b) => a.x - b.x);
  const toSvg = (p: CurvePoint) => ({ x: p.x, y: CURVE_SIZE - p.y });
  const fromEvent = (e: React.PointerEvent): CurvePoint => {
    const svg = svgRef.current!;
    const rect = svg.getBoundingClientRect();
    const x = Math.max(0, Math.min(CURVE_SIZE, ((e.clientX - rect.left) / rect.width) * CURVE_SIZE));
    const y = Math.max(0, Math.min(CURVE_SIZE, ((e.clientY - rect.top) / rect.height) * CURVE_SIZE));
    return { x: Math.round(x), y: Math.round(CURVE_SIZE - y) };
  };

  const grid = [0, 64, 128, 192, 256];
  const pathD =
    "M " + sorted.map((p) => `${p.x},${CURVE_SIZE - p.y}`).join(" L ");

  const stroke =
    channel === "r" ? "#f87171" : channel === "g" ? "#4ade80" : channel === "b" ? "#60a5fa" : "#e4e4e7";

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${CURVE_SIZE} ${CURVE_SIZE}`}
      className="aspect-square w-full touch-none select-none rounded-xl border border-zinc-700 bg-black/60"
      role="img"
      aria-label={`${channel} tone curve editor`}
      onPointerDown={(e) => {
        if ((e.target as Element).tagName === "circle") return;
        const p = fromEvent(e);
        const next = [...sorted, p].sort((a, b) => a.x - b.x);
        onChange(next);
        setDragIdx(next.findIndex((q) => q.x === p.x && q.y === p.y));
        (e.target as Element).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (dragIdx === null) return;
        const p = fromEvent(e);
        const next = sorted.map((q, i) => {
          if (i !== dragIdx) return q;
          const isFirst = i === 0;
          const isLast = i === sorted.length - 1;
          return {
            x: isFirst ? 0 : isLast ? 255 : Math.max(1, Math.min(254, p.x)),
            y: p.y,
          };
        });
        onChange(next);
      }}
      onPointerUp={() => setDragIdx(null)}
      onPointerCancel={() => setDragIdx(null)}
    >
      {grid.map((g) => (
        <g key={g} stroke="#3f3f46" strokeWidth="1">
          <line x1={g} y1={0} x2={g} y2={CURVE_SIZE} />
          <line x1={0} y1={g} x2={CURVE_SIZE} y2={g} />
        </g>
      ))}
      <line x1={0} y1={CURVE_SIZE} x2={CURVE_SIZE} y2={0} stroke="#52525b" strokeWidth="1" strokeDasharray="5 4" />
      <path d={pathD} fill="none" stroke={stroke} strokeWidth="2.5" />
      {sorted.map((p, i) => {
        const s = toSvg(p);
        const isEnd = i === 0 || i === sorted.length - 1;
        return (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={isEnd ? 7 : 8}
            fill={isEnd ? "#71717a" : stroke}
            stroke="#09090b"
            strokeWidth="2"
            style={{ cursor: "grab" }}
            onPointerDown={(e) => {
              e.stopPropagation();
              setDragIdx(i);
              (e.target as Element).setPointerCapture?.(e.pointerId);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (isEnd || sorted.length <= 2) return;
              onChange(sorted.filter((_, j) => j !== i));
            }}
          >
            <title>{isEnd ? "Endpoint (drag vertically)" : "Drag to move · double-click to remove"}</title>
          </circle>
        );
      })}
    </svg>
  );
}

export default function Editor() {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolId>("move");
  const [selId, setSelId] = useState<string | null>(null);
  const [uiVersion, setUiVersion] = useState(0);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [aspect, setAspect] = useState<number | null>(null);
  const [resizeW, setResizeW] = useState(0);
  const [resizeH, setResizeH] = useState(0);
  const [resizePct, setResizePct] = useState(100);
  const [lockAspect, setLockAspect] = useState(true);
  const [resizeError, setResizeError] = useState<string | null>(null);
  const [jpgQuality, setJpgQuality] = useState(0.9);
  const [fileName, setFileName] = useState("pixelmint");
  const [histVersion, setHistVersion] = useState(0);
  // brush / eraser
  const [brushColor, setBrushColor] = useState("#a78bfa");
  const [brushSize, setBrushSize] = useState(24);
  const [brushOpacity, setBrushOpacity] = useState(100);
  const [eraserSize, setEraserSize] = useState(48);
  const [eraserOpacity, setEraserOpacity] = useState(100);
  // shapes
  const [shapeKind, setShapeKind] = useState<ShapeKind>("rect");
  const [shapeFill, setShapeFill] = useState("#a78bfa");
  // levels
  const [lvSh, setLvSh] = useState(0);
  const [lvGamma, setLvGamma] = useState(1);
  const [lvHi, setLvHi] = useState(255);
  // curves
  const [curveChannel, setCurveChannel] = useState<CurveChannel>("master");
  const [curvePoints, setCurvePoints] = useState<Record<CurveChannel, CurvePoint[]>>(freshCurveSet);
  // clone stamp
  const [cloneMode, setCloneMode] = useState<"clone" | "heal">("clone");
  const [cloneSize, setCloneSize] = useState(48);
  // effects (vignette + tilt-shift)
  const [vigStrength, setVigStrength] = useState(0);
  const [vigFeather, setVigFeather] = useState(60);
  const [tsCenter, setTsCenter] = useState(50);
  const [tsWidth, setTsWidth] = useState(35);
  const [tsBlur, setTsBlur] = useState(0);
  // perspective crop
  const [perspQuad, setPerspQuad] = useState<Pt[] | null>(null);
  const [perspW, setPerspW] = useState(0);
  const [perspH, setPerspH] = useState(0);
  const [perspLock, setPerspLock] = useState(true);
  const [perspBusy, setPerspBusy] = useState(false);
  const [perspError, setPerspError] = useState<string | null>(null);
  // batch resize & export
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [batchMode, setBatchMode] = useState<BatchResizeMode>("percent");
  const [batchPercent, setBatchPercent] = useState(50);
  const [batchMaxDim, setBatchMaxDim] = useState(1920);
  const [batchExactW, setBatchExactW] = useState(1920);
  const [batchExactH, setBatchExactH] = useState(1080);
  const [batchLock, setBatchLock] = useState(true);
  const [batchFormat, setBatchFormat] = useState<"png" | "jpeg" | "webp">("jpeg");
  const [batchBusy, setBatchBusy] = useState(false);
  // layer rename
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const layersRef = useRef<Layer[]>([]);
  const docRef = useRef({ w: 0, h: 0 });
  const historyRef = useRef<string[]>([]);
  const hIndexRef = useRef(-1);
  const cropDrag = useRef<null | {
    mode: "new" | "move";
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    w: number;
    h: number;
  }>(null);
  const moveDrag = useRef<null | { id: string; dx: number; dy: number; moved: boolean }>(null);
  const paintRef = useRef<null | {
    layerId: string;
    size: number;
    color: string;
    opacity: number;
    eraser: boolean;
    lx: number;
    ly: number;
    painted: boolean;
  }>(null);
  const levelsRef = useRef<{ backup: HTMLCanvasElement | null; targetId: string | null }>({
    backup: null,
    targetId: null,
  });
  const curvesRef = useRef<{ backup: HTMLCanvasElement | null; targetId: string | null }>({
    backup: null,
    targetId: null,
  });
  const effectsRef = useRef<{ backup: HTMLCanvasElement | null; targetId: string | null }>({
    backup: null,
    targetId: null,
  });
  const cloneRef = useRef<null | {
    targetId: string;
    snapshot: HTMLCanvasElement;
    ox: number; // source offset: sample at (dab + ox, dab + oy)
    oy: number;
    lx: number;
    ly: number;
    size: number;
    heal: boolean;
    painted: boolean;
  }>(null);
  const cloneSourceRef = useRef<{ x: number; y: number } | null>(null); // layer-canvas coords
  const perspDrag = useRef<number | null>(null);
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const batchItemsRef = useRef<BatchItem[]>([]);
  batchItemsRef.current = batchItems;
  const addImageInputRef = useRef<HTMLInputElement | null>(null);
  const textCountRef = useRef(0);
  const shapeCountRef = useRef(0);
  const paintCountRef = useRef(0);
  const imageCountRef = useRef(0);
  const undoRef = useRef<() => void>(() => {});
  const redoRef = useRef<() => void>(() => {});

  const bump = () => setUiVersion((v) => v + 1);
  const canUndo = hIndexRef.current > 0;
  const canRedo = hIndexRef.current < historyRef.current.length - 1;

  const setDocDims = (w: number, h: number) => {
    docRef.current = { w: Math.round(w), h: Math.round(h) };
    setDims({ ...docRef.current });
    setResizeW(docRef.current.w);
    setResizeH(docRef.current.h);
    setResizePct(100);
  };

  const getSelected = (): Layer | null =>
    layersRef.current.find((l) => l.id === selId) ?? null;

  const topImageLayer = (): ImageLayer | null => {
    for (let i = layersRef.current.length - 1; i >= 0; i--) {
      const l = layersRef.current[i];
      if (l.type === "image" && l.visible) return l;
    }
    return null;
  };

  /* ---------------- history (layer-stack snapshots) ---------------- */

  const pushHistory = () => {
    const h = historyRef.current;
    h.length = hIndexRef.current + 1;
    h.push(
      JSON.stringify({
        w: docRef.current.w,
        h: docRef.current.h,
        layers: serializeLayers(layersRef.current),
      })
    );
    if (h.length > HISTORY_CAP) h.shift();
    hIndexRef.current = h.length - 1;
    setHistVersion((v) => v + 1);
  };

  /** Apply a destructive op to the layer stack, snapshot history, redraw. */
  const commit = (mutate: () => void) => {
    mutate();
    pushHistory();
    bump();
  };

  const restoreSnapshot = async (json: string) => {
    try {
      const snap = JSON.parse(json) as { w: number; h: number; layers: SerializedLayer[] };
      const layers = await deserializeLayers(snap.layers);
      layersRef.current = layers;
      docRef.current = { w: snap.w, h: snap.h };
      setDims({ w: snap.w, h: snap.h });
      setResizeW(snap.w);
      setResizeH(snap.h);
      setResizePct(100);
      setSelId((prev) =>
        layers.some((l) => l.id === prev) ? prev : layers.length ? layers[layers.length - 1].id : null
      );
      setCropRect(null);
      setHistVersion((v) => v + 1);
      bump();
    } catch {
      /* keep current state if a snapshot is corrupt */
    }
  };

  const clearLevelsState = () => {
    levelsRef.current = { backup: null, targetId: null };
  };

  const undo = () => {
    if (hIndexRef.current > 0) {
      clearLevelsState();
      clearCurvesState();
      clearEffectsState();
      hIndexRef.current -= 1;
      void restoreSnapshot(historyRef.current[hIndexRef.current]);
    }
  };

  const redo = () => {
    if (hIndexRef.current < historyRef.current.length - 1) {
      clearLevelsState();
      clearCurvesState();
      clearEffectsState();
      hIndexRef.current += 1;
      void restoreSnapshot(historyRef.current[hIndexRef.current]);
    }
  };

  undoRef.current = undo;
  redoRef.current = redo;

  /* ---------------- composite render ---------------- */

  const render = () => {
    const view = previewRef.current;
    if (!view || !imageLoaded) return;
    const { w, h } = docRef.current;
    if (!w || !h) return;
    if (view.width !== w || view.height !== h) {
      view.width = w;
      view.height = h;
    }
    const ctx = view.getContext("2d")!;
    compositeLayers(ctx, layersRef.current);

    const sel = getSelected();
    if (sel && (tool === "move" || tool === "text")) {
      const b = layerBounds(sel, ctx);
      ctx.save();
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = Math.max(1.5, w / 600);
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.restore();
    }

    if (tool === "crop" && cropRect && cropRect.w > 0 && cropRect.h > 0) {
      const r = cropRect;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.beginPath();
      ctx.rect(0, 0, view.width, view.height);
      ctx.rect(r.x, r.y, r.w, r.h);
      ctx.fill("evenodd");
      ctx.restore();
      const lw = Math.max(2, view.width / 500);
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = lw;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = "rgba(167,139,250,0.55)";
      ctx.lineWidth = Math.max(1, lw / 2);
      for (let i = 1; i < 3; i++) {
        const gx = r.x + (r.w * i) / 3;
        const gy = r.y + (r.h * i) / 3;
        ctx.beginPath();
        ctx.moveTo(gx, r.y);
        ctx.lineTo(gx, r.y + r.h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r.x, gy);
        ctx.lineTo(r.x + r.w, gy);
        ctx.stroke();
      }
      const hs = Math.max(10, view.width / 120);
      ctx.fillStyle = "#a78bfa";
      const corners: [number, number][] = [
        [r.x, r.y],
        [r.x + r.w, r.y],
        [r.x, r.y + r.h],
        [r.x + r.w, r.y + r.h],
      ];
      for (const [cx, cy] of corners) ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
    }

    if (tool === "clone" && cloneSourceRef.current) {
      const s = cloneSourceRef.current;
      const t = ensureCloneTarget();
      const sx = s.x + (t ? t.x : 0);
      const sy = s.y + (t ? t.y : 0);
      const cr = Math.max(8, view.width / 160);
      ctx.save();
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = Math.max(1.5, view.width / 700);
      ctx.beginPath();
      ctx.arc(sx, sy, cr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx - cr, sy);
      ctx.lineTo(sx + cr, sy);
      ctx.moveTo(sx, sy - cr);
      ctx.lineTo(sx, sy + cr);
      ctx.stroke();
      ctx.restore();
    }

    if (tool === "perspective" && perspQuad) {
      const q = perspQuad;
      // Dim everything outside the quad.
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.beginPath();
      ctx.rect(0, 0, view.width, view.height);
      ctx.moveTo(q[0].x, q[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(q[i].x, q[i].y);
      ctx.closePath();
      ctx.fill("evenodd");
      ctx.restore();
      // Quad edges.
      ctx.save();
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = Math.max(2, view.width / 500);
      ctx.beginPath();
      ctx.moveTo(q[0].x, q[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(q[i].x, q[i].y);
      ctx.closePath();
      ctx.stroke();
      // Corner handles.
      const hs = Math.max(12, view.width / 110);
      ctx.fillStyle = "#a78bfa";
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = Math.max(1.5, view.width / 700);
      for (const p of q) {
        ctx.beginPath();
        ctx.rect(p.x - hs / 2, p.y - hs / 2, hs, hs);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  useEffect(() => {
    render();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiVersion, cropRect, tool, imageLoaded, dims, perspQuad]);

  /* ---------------- loading ---------------- */

  const resetEditorState = () => {
    layersRef.current = [];
    historyRef.current = [];
    hIndexRef.current = -1;
    clearLevelsState();
    clearCurvesState();
    clearEffectsState();
    cloneRef.current = null;
    cloneSourceRef.current = null;
    perspDrag.current = null;
    setSelId(null);
    setCropRect(null);
    setAspect(null);
    setLvSh(0);
    setLvGamma(1);
    setLvHi(255);
    setCurvePoints(freshCurveSet());
    setCurveChannel("master");
    setPerspQuad(null);
    setPerspError(null);
    setPerspBusy(false);
    setResizeError(null);
    setRenamingId(null);
    clearBatch();
    textCountRef.current = 0;
    shapeCountRef.current = 0;
    paintCountRef.current = 0;
    imageCountRef.current = 0;
  };

  const loadFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    setError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = makeCanvas(w, h);
      const cctx = canvas.getContext("2d")!;
      cctx.imageSmoothingQuality = "high";
      cctx.drawImage(img, 0, 0, w, h);
      resetEditorState();
      const bg: ImageLayer = {
        id: newLayerId(),
        name: "Background",
        type: "image",
        visible: true,
        opacity: 100,
        blendMode: "source-over",
        x: 0,
        y: 0,
        canvas,
        adjustments: { ...DEFAULT_ADJUSTMENTS },
      };
      layersRef.current = [bg];
      setSelId(bg.id);
      setDocDims(w, h);
      setTool("move");
      setFileName(file.name.replace(/\.[^.]+$/, "") || "pixelmint");
      pushHistory();
      bump();
      setImageLoaded(true);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Could not read that image. Try a different file.");
    };
    img.src = url;
  };

  /** Start from a blank white canvas (for shapes, text, collages). */
  const startBlank = (w: number, h: number) => {
    setError(null);
    const canvas = makeCanvas(w, h);
    const cctx = canvas.getContext("2d")!;
    cctx.fillStyle = "#ffffff";
    cctx.fillRect(0, 0, w, h);
    resetEditorState();
    const bg: ImageLayer = {
      id: newLayerId(),
      name: "Background",
      type: "image",
      visible: true,
      opacity: 100,
      blendMode: "source-over",
      x: 0,
      y: 0,
      canvas,
      adjustments: { ...DEFAULT_ADJUSTMENTS },
    };
    layersRef.current = [bg];
    setSelId(bg.id);
    setDocDims(w, h);
    setTool("move");
    setFileName("pixelmint-design");
    pushHistory();
    bump();
    setImageLoaded(true);
  };

  // Paste an image from the clipboard: loads it, or adds it as a layer
  // when a photo is already open.
  const imageLoadedRef = useRef(false);
  imageLoadedRef.current = imageLoaded;
  const loadFileRef = useRef(loadFile);
  loadFileRef.current = loadFile;
  const addImageLayerRef = useRef<(f: File) => void>(() => {});
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) =>
        i.type.startsWith("image/")
      );
      const file = item?.getAsFile();
      if (!file) return;
      e.preventDefault();
      if (imageLoadedRef.current) addImageLayerRef.current(file);
      else loadFileRef.current(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  /** Upload an extra image as a new layer (scaled to fit, centered). */
  const addImageLayer = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    setError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const { w: dw, h: dh } = docRef.current;
      const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height), dw / img.width, dh / img.height);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = makeCanvas(dw, dh);
      canvas.getContext("2d")!.drawImage(img, Math.round((dw - w) / 2), Math.round((dh - h) / 2), w, h);
      imageCountRef.current += 1;
      const layer: ImageLayer = {
        id: newLayerId(),
        name: file.name.replace(/\.[^.]+$/, "") || `Image ${imageCountRef.current}`,
        type: "image",
        visible: true,
        opacity: 100,
        blendMode: "source-over",
        x: 0,
        y: 0,
        canvas,
        adjustments: { ...DEFAULT_ADJUSTMENTS },
      };
      commit(() => {
        layersRef.current = [...layersRef.current, layer];
        setSelId(layer.id);
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Could not read that image. Try a different file.");
    };
    img.src = url;
  };

  addImageLayerRef.current = addImageLayer;

  /* ---------------- layer operations ---------------- */

  const handleSelectLayer = (id: string) => {
    if (tool === "levels" && id !== selId) {
      applyLevelsCommit();
      setSelId(id);
      const l = layersRef.current.find((x) => x.id === id);
      levelsRef.current = {
        backup: l && l.type === "image" ? copyCanvas(l.canvas) : null,
        targetId: l && l.type === "image" ? id : null,
      };
      setLvSh(0);
      setLvGamma(1);
      setLvHi(255);
      bump();
      return;
    }
    if ((tool === "curves" || tool === "effects") && id !== selId) {
      commitPendingDestructive();
      setSelId(id);
      const l = layersRef.current.find((x) => x.id === id);
      if (l && l.type === "image") {
        const backup = copyCanvas(l.canvas);
        if (tool === "curves") {
          curvesRef.current = { backup, targetId: id };
          setCurvePoints(freshCurveSet());
        } else {
          effectsRef.current = { backup, targetId: id };
        }
      }
      bump();
      return;
    }
    setSelId(id);
    bump();
  };

  const toggleVisible = (id: string) => {
    const l = layersRef.current.find((x) => x.id === id);
    if (!l) return;
    commit(() => {
      l.visible = !l.visible;
    });
  };

  const setLayerOpacity = (id: string, v: number, recordHistory: boolean) => {
    const l = layersRef.current.find((x) => x.id === id);
    if (!l) return;
    l.opacity = v;
    if (recordHistory) pushHistory();
    bump();
  };

  const setLayerBlend = (id: string, mode: Layer["blendMode"]) => {
    const l = layersRef.current.find((x) => x.id === id);
    if (!l) return;
    commit(() => {
      l.blendMode = mode;
    });
  };

  const duplicateLayer = (id: string) => {
    const i = layersRef.current.findIndex((l) => l.id === id);
    if (i < 0) return;
    const copy = cloneLayer(layersRef.current[i]);
    commit(() => {
      const arr = [...layersRef.current];
      arr.splice(i + 1, 0, copy);
      layersRef.current = arr;
      setSelId(copy.id);
    });
  };

  const deleteLayer = (id: string) => {
    if (layersRef.current.length <= 1) return;
    commit(() => {
      layersRef.current = layersRef.current.filter((l) => l.id !== id);
      if (selId === id) {
        const rest = layersRef.current;
        setSelId(rest.length ? rest[rest.length - 1].id : null);
      }
    });
  };

  const moveLayer = (id: string, dir: 1 | -1) => {
    const arr = layersRef.current;
    const i = arr.findIndex((l) => l.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    commit(() => {
      const next = [...arr];
      [next[i], next[j]] = [next[j], next[i]];
      layersRef.current = next;
    });
  };

  const renameLayer = (id: string, name: string) => {
    const l = layersRef.current.find((x) => x.id === id);
    if (!l) return;
    l.name = name.trim() || l.name;
    bump();
  };

  const addTextLayer = (x?: number, y?: number) => {
    const { w, h } = docRef.current;
    textCountRef.current += 1;
    const layer: TextLayer = {
      id: newLayerId(),
      name: `Text ${textCountRef.current}`,
      type: "text",
      visible: true,
      opacity: 100,
      blendMode: "source-over",
      x: x ?? w / 2,
      y: y ?? h / 2,
      content: "Your text",
      font: FONTS[0].value,
      size: Math.max(24, Math.round(w / 18)),
      color: "#ffffff",
    };
    commit(() => {
      layersRef.current = [...layersRef.current, layer];
      setSelId(layer.id);
    });
  };

  const addShapeLayer = () => {
    const { w, h } = docRef.current;
    shapeCountRef.current += 1;
    const sw = Math.round(w * 0.3);
    const sh = shapeKind === "line" ? Math.round(h * 0.2) : Math.round(h * 0.25);
    const layer: Layer = {
      id: newLayerId(),
      name: `${shapeKind[0].toUpperCase()}${shapeKind.slice(1)} ${shapeCountRef.current}`,
      type: "shape",
      visible: true,
      opacity: 100,
      blendMode: "source-over",
      x: Math.round((w - sw) / 2),
      y: Math.round((h - sh) / 2),
      kind: shapeKind,
      fill: shapeFill,
      w: sw,
      h: sh,
      strokeWidth: Math.max(4, Math.round(w / 120)),
    };
    commit(() => {
      layersRef.current = [...layersRef.current, layer];
      setSelId(layer.id);
    });
    setTool("move");
  };

  /** Paint target: selected image layer, else auto-create a transparent one. */
  const ensurePaintTarget = (): ImageLayer | null => {
    const sel = getSelected();
    if (sel && sel.type === "image") return sel;
    const { w, h } = docRef.current;
    if (!w || !h) return null;
    paintCountRef.current += 1;
    const layer: ImageLayer = {
      id: newLayerId(),
      name: `Paint layer ${paintCountRef.current}`,
      type: "image",
      visible: true,
      opacity: 100,
      blendMode: "source-over",
      x: 0,
      y: 0,
      canvas: makeCanvas(w, h),
      adjustments: { ...DEFAULT_ADJUSTMENTS },
    };
    layersRef.current = [...layersRef.current, layer];
    setSelId(layer.id);
    pushHistory();
    bump();
    return layer;
  };

  /* ---------------- levels ---------------- */

  const enterLevels = () => {
    const t = (() => {
      const sel = getSelected();
      if (sel && sel.type === "image") return sel;
      return topImageLayer();
    })();
    if (t) setSelId(t.id);
    levelsRef.current = {
      backup: t ? copyCanvas(t.canvas) : null,
      targetId: t ? t.id : null,
    };
    setLvSh(0);
    setLvGamma(1);
    setLvHi(255);
  };

  const reapplyLevels = (sh: number, gamma: number, hi: number) => {
    const lv = levelsRef.current;
    if (!lv.backup || !lv.targetId) return;
    const layer = layersRef.current.find((l) => l.id === lv.targetId);
    if (!layer || layer.type !== "image") return;
    layer.canvas.getContext("2d")!.drawImage(lv.backup, 0, 0);
    applyLevels(layer.canvas, sh, gamma, hi);
    render();
  };

  const applyLevelsCommit = () => {
    if (levelsRef.current.backup) pushHistory();
    clearLevelsState();
    bump();
  };

  const cancelLevels = () => {
    const lv = levelsRef.current;
    if (lv.backup && lv.targetId) {
      const layer = layersRef.current.find((l) => l.id === lv.targetId);
      if (layer && layer.type === "image") {
        layer.canvas.getContext("2d")!.drawImage(lv.backup, 0, 0);
      }
    }
    clearLevelsState();
    render();
    bump();
  };

  /* ---------------- curves ---------------- */

  const clearCurvesState = () => {
    curvesRef.current = { backup: null, targetId: null };
  };

  const enterCurves = () => {
    const t = (() => {
      const sel = getSelected();
      if (sel && sel.type === "image") return sel;
      return topImageLayer();
    })();
    if (t) setSelId(t.id);
    curvesRef.current = {
      backup: t ? copyCanvas(t.canvas) : null,
      targetId: t ? t.id : null,
    };
    setCurvePoints(freshCurveSet());
    setCurveChannel("master");
  };

  const reapplyCurves = (pts: Record<CurveChannel, CurvePoint[]>) => {
    const cv = curvesRef.current;
    if (!cv.backup || !cv.targetId) return;
    const layer = layersRef.current.find((l) => l.id === cv.targetId);
    if (!layer || layer.type !== "image") return;
    layer.canvas.getContext("2d")!.drawImage(cv.backup, 0, 0);
    applyCurvesToCanvas(layer.canvas, pts);
    render();
  };

  const applyCurvesCommit = () => {
    if (curvesRef.current.backup) pushHistory();
    clearCurvesState();
    bump();
  };

  const cancelCurves = () => {
    const cv = curvesRef.current;
    if (cv.backup && cv.targetId) {
      const layer = layersRef.current.find((l) => l.id === cv.targetId);
      if (layer && layer.type === "image") {
        layer.canvas.getContext("2d")!.drawImage(cv.backup, 0, 0);
      }
    }
    clearCurvesState();
    render();
    bump();
  };

  /* ---------------- effects (vignette + tilt-shift) ---------------- */

  const clearEffectsState = () => {
    effectsRef.current = { backup: null, targetId: null };
  };

  const enterEffects = () => {
    const t = (() => {
      const sel = getSelected();
      if (sel && sel.type === "image") return sel;
      return topImageLayer();
    })();
    if (t) setSelId(t.id);
    effectsRef.current = {
      backup: t ? copyCanvas(t.canvas) : null,
      targetId: t ? t.id : null,
    };
    // Start at zero so the preview matches the sliders exactly and
    // merely visiting (then leaving) the Effects tab changes nothing.
    setVigStrength(0);
    setVigFeather(60);
    setTsCenter(50);
    setTsWidth(35);
    setTsBlur(0);
  };

  const reapplyEffects = (
    vs: number,
    vf: number,
    tc: number,
    tw: number,
    tb: number
  ) => {
    const ef = effectsRef.current;
    if (!ef.backup || !ef.targetId) return;
    const layer = layersRef.current.find((l) => l.id === ef.targetId);
    if (!layer || layer.type !== "image") return;
    layer.canvas.getContext("2d")!.drawImage(ef.backup, 0, 0);
    if (vs > 0) applyVignetteToCanvas(layer.canvas, vs, vf);
    if (tb > 0) applyTiltShiftToCanvas(layer.canvas, tc, tw, tb);
    render();
  };

  const applyEffectsCommit = () => {
    if (effectsRef.current.backup) pushHistory();
    clearEffectsState();
    bump();
  };

  const cancelEffects = () => {
    const ef = effectsRef.current;
    if (ef.backup && ef.targetId) {
      const layer = layersRef.current.find((l) => l.id === ef.targetId);
      if (layer && layer.type === "image") {
        layer.canvas.getContext("2d")!.drawImage(ef.backup, 0, 0);
      }
    }
    clearEffectsState();
    render();
    bump();
  };

  /** Commit any pending destructive preview (levels/curves/effects). */
  const commitPendingDestructive = () => {
    if (levelsRef.current.backup) applyLevelsCommit();
    if (curvesRef.current.backup) applyCurvesCommit();
    if (effectsRef.current.backup) applyEffectsCommit();
  };

  /** Discard any pending destructive preview. */
  const cancelPendingDestructive = () => {
    if (levelsRef.current.backup) cancelLevels();
    if (curvesRef.current.backup) cancelCurves();
    if (effectsRef.current.backup) cancelEffects();
  };

  /* ---------------- clone stamp ---------------- */

  /** Clone target: selected image layer, else the topmost visible image layer. */
  const ensureCloneTarget = (): ImageLayer | null => {
    const sel = getSelected();
    if (sel && sel.type === "image") return sel;
    return topImageLayer();
  };

  /**
   * Stamp one clone dab. Samples from the stroke-start snapshot so a long
   * stroke never feeds back into itself. Heal mode uses a soft radial
   * feather so the patch blends into its surroundings (simplified heal:
   * no texture synthesis — edges are feathered, tones are copied as-is).
   */
  const stampCloneDab = (
    target: ImageLayer,
    snapshot: HTMLCanvasElement,
    dx: number,
    dy: number,
    size: number,
    ox: number,
    oy: number,
    heal: boolean
  ) => {
    const r = Math.max(1, size / 2);
    const sx = dx + ox - r;
    const sy = dy + oy - r;
    const ctx = target.canvas.getContext("2d")!;
    if (!heal) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(snapshot, sx, sy, size, size, dx - r, dy - r, size, size);
      ctx.restore();
    } else {
      const dab = makeCanvas(size, size);
      const dctx = dab.getContext("2d")!;
      dctx.drawImage(snapshot, sx, sy, size, size, 0, 0, size, size);
      dctx.globalCompositeOperation = "destination-in";
      const g = dctx.createRadialGradient(r, r, 0, r, r, r);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.55, "rgba(0,0,0,0.7)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      dctx.fillStyle = g;
      dctx.fillRect(0, 0, size, size);
      ctx.drawImage(dab, dx - r, dy - r);
    }
  };

  /* ---------------- perspective crop ---------------- */

  const enterPerspective = () => {
    const { w, h } = docRef.current;
    if (!w || !h) return;
    const quad: Pt[] = [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];
    setPerspQuad(quad);
    const d = quadOutputDims(quad);
    setPerspW(d.w);
    setPerspH(d.h);
    setPerspLock(true);
    setPerspError(null);
  };

  /**
   * Apply the perspective warp. Every image layer is projectively warped
   * (quad → output rect); text/shape anchor points are mapped through the
   * same homography and their sizes scaled by the local area scale.
   * One undo step.
   */
  const applyPerspective = async () => {
    const quad = perspQuad;
    if (!quad || perspBusy) return;
    const outW = Math.round(perspW);
    const outH = Math.round(perspH);
    if (!outW || !outH || outW < 1 || outH < 1 || outW > 4000 || outH > 4000) {
      setPerspError("Output size must be between 1 and 4000 px.");
      return;
    }
    if (Math.abs(quadArea(quad)) < 100) {
      setPerspError("The corner quad is degenerate — spread the corners out.");
      return;
    }
    setPerspError(null);
    setPerspBusy(true);
    // Let the busy indicator paint before the heavy warp loop.
    await new Promise((r) => setTimeout(r, 30));
    try {
      const dst: Pt[] = [
        { x: 0, y: 0 },
        { x: outW, y: 0 },
        { x: outW, y: outH },
        { x: 0, y: outH },
      ];
      const Hdoc = solveHomography(quad, dst);
      commit(() => {
        for (const layer of layersRef.current) {
          if (layer.type === "image") {
            // Quad is in doc coords; shift into this layer's canvas coords.
            const srcQuad = quad.map((p) => ({ x: p.x - layer.x, y: p.y - layer.y }));
            const H = solveHomography(srcQuad, dst);
            layer.canvas = warpCanvasHomography(layer.canvas, H, outW, outH);
            layer.x = 0;
            layer.y = 0;
          } else {
            const p = applyHomography(Hdoc, layer.x, layer.y);
            // Local area scale from the Jacobian, for sizes.
            const e = 1;
            const px = applyHomography(Hdoc, layer.x + e, layer.y);
            const py = applyHomography(Hdoc, layer.x, layer.y + e);
            const sx = Math.hypot(px.x - p.x, px.y - p.y) / e;
            const sy = Math.hypot(py.x - p.x, py.y - p.y) / e;
            const s = Math.sqrt(Math.max(1e-6, sx * sy));
            layer.x = p.x;
            layer.y = p.y;
            if (layer.type === "text") {
              layer.size = Math.max(4, layer.size * s);
            } else {
              layer.w *= s;
              layer.h *= s;
              layer.strokeWidth = Math.max(1, layer.strokeWidth * s);
            }
          }
        }
        setDocDims(outW, outH);
        setPerspQuad(null);
      });
    } catch {
      setPerspError("Could not solve the warp for these corners — try a simpler quad.");
    } finally {
      setPerspBusy(false);
    }
  };

  /* ---------------- batch resize & export ---------------- */

  const batchOptions = (): BatchResizeOptions => ({
    mode: batchMode,
    percent: batchPercent,
    maxDim: batchMaxDim,
    exactW: batchExactW,
    exactH: batchExactH,
    lockAspect: batchLock,
  });

  const addBatchFiles = (files: FileList | File[]) => {
    const arr = [...files].filter((f) => f.type.startsWith("image/"));
    if (!arr.length) return;
    for (const file of arr) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const item: BatchItem = {
          id: newLayerId(),
          name: file.name.replace(/\.[^.]+$/, "") || "image",
          url,
          img,
          w: img.width,
          h: img.height,
        };
        setBatchItems((prev) => [...prev, item]);
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    }
  };

  const removeBatchItem = (id: string) => {
    const item = batchItemsRef.current.find((b) => b.id === id);
    if (item) URL.revokeObjectURL(item.url);
    setBatchItems((prev) => prev.filter((b) => b.id !== id));
  };

  const clearBatch = () => {
    for (const item of batchItemsRef.current) URL.revokeObjectURL(item.url);
    setBatchItems([]);
  };

  const exportBatch = async () => {
    const items = batchItemsRef.current;
    if (!items.length || batchBusy) return;
    setBatchBusy(true);
    const opts = batchOptions();
    const ext = batchFormat === "jpeg" ? "jpg" : batchFormat;
    try {
      for (const item of items) {
        const d = calcResizeDimensions(item.w, item.h, opts);
        const canvas = drawResized(item.img, d.w, d.h);
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(
            resolve,
            batchFormat === "jpeg"
              ? "image/jpeg"
              : batchFormat === "webp"
                ? "image/webp"
                : "image/png",
            batchFormat === "png" ? undefined : jpgQuality
          )
        );
        if (blob) downloadBlob(blob, `${item.name}-${d.w}x${d.h}.${ext}`);
        // Small pause so the browser doesn't block sequential downloads.
        await new Promise((r) => setTimeout(r, 350));
      }
    } finally {
      setBatchBusy(false);
    }
  };

  /* ---------------- pointer interaction ---------------- */

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = getPos(e);
    if (tool === "crop") {
      const r = cropRect;
      if (r && r.w > 0 && r.h > 0 && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        cropDrag.current = { mode: "move", sx: p.x, sy: p.y, ox: r.x, oy: r.y, w: r.w, h: r.h };
      } else {
        cropDrag.current = { mode: "new", sx: p.x, sy: p.y, ox: p.x, oy: p.y, w: 0, h: 0 };
        setCropRect({ x: p.x, y: p.y, w: 0, h: 0 });
      }
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (tool === "move") {
      const view = previewRef.current!;
      const hit = hitTest(layersRef.current, p.x, p.y, view.getContext("2d")!);
      if (hit) {
        handleSelectLayer(hit.id);
        moveDrag.current = { id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    } else if (tool === "brush" || tool === "eraser") {
      const target = ensurePaintTarget();
      if (!target) return;
      const eraser = tool === "eraser";
      const size = eraser ? eraserSize : brushSize;
      const ctx = target.canvas.getContext("2d")!;
      const lx = p.x - target.x;
      const ly = p.y - target.y;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = size;
      if (eraser) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = eraserOpacity / 100;
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = brushColor;
        ctx.globalAlpha = brushOpacity / 100;
      }
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 0.01, ly + 0.01);
      ctx.stroke();
      ctx.restore();
      paintRef.current = {
        layerId: target.id,
        size,
        color: brushColor,
        opacity: eraser ? eraserOpacity : brushOpacity,
        eraser,
        lx,
        ly,
        painted: true,
      };
      render();
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (tool === "text") {
      addTextLayer(Math.round(p.x), Math.round(p.y));
    } else if (tool === "clone") {
      const target = ensureCloneTarget();
      if (!target) return;
      const lx = p.x - target.x;
      const ly = p.y - target.y;
      if (e.altKey) {
        cloneSourceRef.current = { x: lx, y: ly };
        setError(null);
        bump(); // redraw the source marker
        return;
      }
      const src = cloneSourceRef.current;
      if (!src) {
        setError("Alt+click (Option+click on Mac) on the photo first to pick the clone source.");
        return;
      }
      setError(null);
      const heal = cloneMode === "heal";
      const snapshot = copyCanvas(target.canvas);
      stampCloneDab(target, snapshot, lx, ly, cloneSize, src.x - lx, src.y - ly, heal);
      cloneRef.current = {
        targetId: target.id,
        snapshot,
        ox: src.x - lx,
        oy: src.y - ly,
        lx,
        ly,
        size: cloneSize,
        heal,
        painted: true,
      };
      render();
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (tool === "perspective") {
      const q = perspQuad;
      if (q) {
        const { w } = docRef.current;
        const grab = Math.max(10, w / 80);
        for (let i = 0; i < 4; i++) {
          if (Math.hypot(p.x - q[i].x, p.y - q[i].y) <= grab) {
            perspDrag.current = i;
            e.currentTarget.setPointerCapture(e.pointerId);
            break;
          }
        }
      }
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = getPos(e);
    const cd = cropDrag.current;
    if (cd && tool === "crop") {
      const { w, h } = docRef.current;
      if (cd.mode === "new") {
        let nw = p.x - cd.sx;
        let nh = p.y - cd.sy;
        if (aspect) {
          const adj = applyAspect(cd.sx, cd.sy, nw, nh, aspect);
          nw = adj.w;
          nh = adj.h;
        }
        setCropRect(normalizeRect(cd.sx, cd.sy, nw, nh, w, h));
      } else {
        const nx = Math.max(0, Math.min(cd.ox + (p.x - cd.sx), w - cd.w));
        const ny = Math.max(0, Math.min(cd.oy + (p.y - cd.sy), h - cd.h));
        setCropRect({ x: Math.round(nx), y: Math.round(ny), w: cd.w, h: cd.h });
      }
      return;
    }
    const md = moveDrag.current;
    if (md && tool === "move") {
      const layer = layersRef.current.find((l) => l.id === md.id);
      if (layer) {
        layer.x = p.x - md.dx;
        layer.y = p.y - md.dy;
        md.moved = true;
        render();
      }
      return;
    }
    if (perspDrag.current !== null && tool === "perspective" && perspQuad) {
      const { w, h } = docRef.current;
      const i = perspDrag.current;
      const next = perspQuad.map((pt, j) =>
        j === i
          ? {
              x: Math.max(0, Math.min(w, Math.round(p.x))),
              y: Math.max(0, Math.min(h, Math.round(p.y))),
            }
          : pt
      );
      setPerspQuad(next);
      if (perspLock) {
        const d = quadOutputDims(next);
        setPerspW(d.w);
        setPerspH(d.h);
      }
      return;
    }
    const cr = cloneRef.current;
    if (cr && tool === "clone") {
      const layer = layersRef.current.find((l) => l.id === cr.targetId);
      if (layer && layer.type === "image") {
        const nx = p.x - layer.x;
        const ny = p.y - layer.y;
        const dist = Math.hypot(nx - cr.lx, ny - cr.ly);
        const step = Math.max(1, cr.size * 0.35);
        const n = Math.max(1, Math.floor(dist / step));
        for (let i = 1; i <= n; i++) {
          const ix = cr.lx + ((nx - cr.lx) * i) / n;
          const iy = cr.ly + ((ny - cr.ly) * i) / n;
          stampCloneDab(layer, cr.snapshot, ix, iy, cr.size, cr.ox, cr.oy, cr.heal);
        }
        cr.lx = nx;
        cr.ly = ny;
        cr.painted = true;
        render();
      }
      return;
    }
    const pr = paintRef.current;
    if (pr && (tool === "brush" || tool === "eraser")) {
      const layer = layersRef.current.find((l) => l.id === pr.layerId);
      if (layer && layer.type === "image") {
        const ctx = layer.canvas.getContext("2d")!;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = pr.size;
        if (pr.eraser) {
          ctx.globalCompositeOperation = "destination-out";
          ctx.globalAlpha = pr.opacity / 100;
        } else {
          ctx.globalCompositeOperation = "source-over";
          ctx.strokeStyle = pr.color;
          ctx.globalAlpha = pr.opacity / 100;
        }
        const nx = p.x - layer.x;
        const ny = p.y - layer.y;
        ctx.beginPath();
        ctx.moveTo(pr.lx, pr.ly);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.restore();
        pr.lx = nx;
        pr.ly = ny;
        pr.painted = true;
        render();
      }
    }
  };

  const onPointerUp = () => {
    if (cropDrag.current?.mode === "new") {
      setCropRect((prev) => (prev && (prev.w < 4 || prev.h < 4) ? null : prev));
    }
    cropDrag.current = null;
    if (moveDrag.current) {
      if (moveDrag.current.moved) {
        pushHistory();
        bump();
      }
      moveDrag.current = null;
    }
    if (paintRef.current) {
      if (paintRef.current.painted) {
        pushHistory();
        bump();
      }
      paintRef.current = null;
    }
    if (cloneRef.current) {
      if (cloneRef.current.painted) {
        pushHistory();
        bump();
      }
      cloneRef.current = null;
    }
    perspDrag.current = null;
  };

  /* ---------------- destructive ops ---------------- */

  const rotate = (dir: 1 | -1) => {
    commit(() => {
      const { w, h } = docRef.current;
      if (dir === 1) rotateLayers90CW(layersRef.current, w, h);
      else rotateLayers90CCW(layersRef.current, w, h);
      setDocDims(h, w);
      setCropRect(null);
    });
  };

  const flip = (horizontal: boolean) => {
    commit(() => {
      const { w, h } = docRef.current;
      if (horizontal) flipLayersH(layersRef.current, w);
      else flipLayersV(layersRef.current, h);
      setCropRect(null);
    });
  };

  const applyCrop = () => {
    if (!cropRect || cropRect.w < 1 || cropRect.h < 1) return;
    const r = { ...cropRect };
    commit(() => {
      const d = cropLayers(layersRef.current, r);
      setDocDims(d.w, d.h);
      setCropRect(null);
    });
  };

  const applyResize = () => {
    const w = Math.round(resizeW);
    const h = Math.round(resizeH);
    if (!w || !h || w < 1 || h < 1) {
      setResizeError("Enter valid width and height in pixels.");
      return;
    }
    if (w > 8000 || h > 8000) {
      setResizeError("Maximum dimension is 8000px.");
      return;
    }
    setResizeError(null);
    commit(() => {
      const old = docRef.current;
      if (w !== old.w || h !== old.h) resizeLayers(layersRef.current, old.w, old.h, w, h);
      setDocDims(w, h);
    });
  };

  const exportImage = (format: "png" | "jpeg" | "webp") => {
    const { w, h } = docRef.current;
    if (!w || !h) return;
    const out = makeCanvas(w, h);
    const ctx = out.getContext("2d")!;
    if (format === "jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    for (const layer of layersRef.current) {
      if (layer.visible) drawLayer(ctx, layer);
    }
    out.toBlob(
      (blob) => {
        if (blob)
          downloadBlob(
            blob,
            `${fileName || "pixelmint"}-edited.${format === "jpeg" ? "jpg" : format}`
          );
      },
      format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png",
      format === "png" ? undefined : jpgQuality
    );
  };

  /* ---------------- keyboard shortcuts ---------------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      )
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redoRef.current();
        else undoRef.current();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redoRef.current();
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && imageLoaded) {
        const k = e.key.toLowerCase();
        if (k === "v") selectTool("move");
        else if (k === "b") selectTool("brush");
        else if (k === "e") selectTool("eraser");
        else if (k === "s") selectTool("clone");
        else if (k === "t") selectTool("text");
        else if (k === "c") selectTool("crop");
        else if ((k === "delete" || k === "backspace") && selId) {
          const l = layersRef.current.find((x) => x.id === selId);
          if (l) deleteLayer(l.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageLoaded, selId, tool]);

  /* ---------------- tool switching ---------------- */

  const selectTool = (t: ToolId) => {
    if (tool === "levels" && t !== "levels") {
      applyLevelsCommit();
    }
    if (tool === "curves" && t !== "curves") {
      applyCurvesCommit();
    }
    if (tool === "effects" && t !== "effects") {
      applyEffectsCommit();
    }
    setTool(t);
    if (t === "crop") setCropRect(null);
    if (t === "levels") enterLevels();
    if (t === "curves") enterCurves();
    if (t === "effects") enterEffects();
    if (t === "perspective") enterPerspective();
    if (t !== "perspective") setPerspQuad(null);
    if (t !== "clone") {
      cloneRef.current = null;
    }
  };

  const applyAspectAndFix = (ratio: number | null) => {
    setAspect(ratio);
    if (ratio && cropRect && cropRect.w > 4 && cropRect.h > 4) {
      const { w, h } = docRef.current;
      const adj = applyAspect(cropRect.x, cropRect.y, cropRect.w, cropRect.h, ratio);
      setCropRect(normalizeRect(cropRect.x, cropRect.y, adj.w, adj.h, w, h));
    }
  };

  const selected = getSelected();
  const adjustLayer: ImageLayer | null =
    selected && selected.type === "image" ? selected : topImageLayer();
  const activePreset = FILTER_PRESETS.find(
    (p) =>
      adjustLayer &&
      JSON.stringify(p.adjustments) === JSON.stringify(adjustLayer.adjustments)
  );
  const levelsTargetId = levelsRef.current.targetId;
  const levelsLayer =
    layersRef.current.find((l) => l.id === levelsTargetId) ?? null;
  const curvesTargetId = curvesRef.current.targetId;
  const curvesLayer =
    layersRef.current.find((l) => l.id === curvesTargetId) ?? null;
  const effectsTargetId = effectsRef.current.targetId;
  const effectsLayer =
    layersRef.current.find((l) => l.id === effectsTargetId) ?? null;
  const cloneTarget = ensureCloneTarget();

  /* ---------------- render ---------------- */

  if (!imageLoaded) {
    return (
      <div className="bg-zinc-950">
        <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6">
          <h1 className="text-center text-3xl font-extrabold tracking-tight text-zinc-50 sm:text-4xl">
            Free online photo editor
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-zinc-400">
            Layers, brushes, curves, clone stamp and filters — a Photoshop-style
            editor right in your browser. Your photo never leaves your device.
          </p>
        </div>
        <Dropzone onFile={loadFile} error={error} />
        <div className="mx-auto w-full max-w-2xl px-4 pb-10 sm:px-6">
          <p className="text-center text-sm text-zinc-400">
            Tip: you can also paste an image from your clipboard (Ctrl+V / ⌘V).
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-sm font-medium text-zinc-400">Or start blank:</span>
            {[
              { label: "Square 1080×1080", w: 1080, h: 1080 },
              { label: "Story 1080×1920", w: 1080, h: 1920 },
              { label: "Wide 1920×1080", w: 1920, h: 1080 },
              { label: "A4-ish 1240×1754", w: 1240, h: 1754 },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => startBlank(s.w, s.h)}
                className="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6">
          <div className="grid gap-4 text-center sm:grid-cols-3">
            {[
              ["Layers", "Stack images, text and shapes with blend modes."],
              ["Private", "Everything runs locally — nothing is uploaded."],
              ["Free forever", "All tools free, no watermarks on downloads."],
            ].map(([t, b]) => (
              <div key={t} className="rounded-2xl bg-zinc-900 p-5">
                <p className="font-bold text-zinc-100">{t}</p>
                <p className="mt-1 text-sm text-zinc-400">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const panelClass = "space-y-5";
  const cursorFor =
    tool === "crop" || tool === "brush" || tool === "eraser" || tool === "clone" || tool === "perspective"
      ? "crosshair"
      : tool === "move"
        ? "move"
        : tool === "text"
          ? "text"
          : "default";
  const needsTouchNone =
    tool === "crop" || tool === "move" || tool === "brush" || tool === "eraser" || tool === "text" || tool === "clone" || tool === "perspective";

  return (
    <div className="bg-zinc-950 text-zinc-100">
      {/* Toolbar */}
      <div className="border-b border-zinc-800 bg-zinc-900/80">
        <div className="scrollbar-thin mx-auto flex w-full max-w-6xl items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTool(t.id)}
              className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tool === t.id
                  ? "bg-violet-600 text-white shadow"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
          <div className="mx-1 h-6 w-px shrink-0 bg-zinc-700" aria-hidden />
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="shrink-0 rounded-xl bg-zinc-800 px-3.5 py-2 text-sm font-semibold text-zinc-300 transition enabled:hover:bg-zinc-700 enabled:hover:text-white disabled:opacity-40"
          >
            ↩ Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="shrink-0 rounded-xl bg-zinc-800 px-3.5 py-2 text-sm font-semibold text-zinc-300 transition enabled:hover:bg-zinc-700 enabled:hover:text-white disabled:opacity-40"
          >
            ↪ Redo
          </button>
          <div className="mx-1 h-6 w-px shrink-0 bg-zinc-700" aria-hidden />
          <button
            type="button"
            onClick={() => {
              cancelPendingDestructive();
              resetEditorState();
              setImageLoaded(false);
              setError(null);
              setDims({ w: 0, h: 0 });
              docRef.current = { w: 0, h: 0 };
            }}
            className="shrink-0 rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
          >
            New photo
          </button>
          <span className="ml-auto hidden shrink-0 font-mono text-xs text-zinc-500 sm:block">
            {dims.w} × {dims.h}px · {layersRef.current.length} layer
            {layersRef.current.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {error && (
        <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
          <p
            role="alert"
            className="flex items-center justify-between gap-4 rounded-xl bg-red-950 px-4 py-2.5 text-sm font-medium text-red-200"
          >
            {error}
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="shrink-0 rounded-lg px-2 py-0.5 text-red-300 transition hover:bg-red-900"
            >
              ✕
            </button>
          </p>
        </div>
      )}

      {/* Canvas + panels */}
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 py-4 sm:px-6 lg:flex-row lg:gap-6">
        <div className="flex min-h-[40vh] flex-1 items-center justify-center overflow-auto rounded-2xl bg-black/40 p-3">
          <canvas
            ref={previewRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="max-h-[68vh] max-w-full rounded-lg shadow-2xl"
            style={{ touchAction: needsTouchNone ? "none" : "auto", cursor: cursorFor }}
            aria-label="Photo canvas — use the tools to edit"
          />
        </div>

        <aside className="mt-4 w-full shrink-0 rounded-2xl bg-zinc-900 p-5 lg:mt-0 lg:w-96">
          {tool === "move" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Move <span className="ml-1 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] normal-case text-zinc-500">V</span>
              </h2>
              <p className="text-xs leading-relaxed text-zinc-500">
                Click a layer on the canvas (or in the Layers panel) to select
                it, then drag to reposition it. Selected layer:{" "}
                <span className="font-semibold text-zinc-300">{selected?.name ?? "none"}</span>
              </p>
            </div>
          )}

          {tool === "brush" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Brush <span className="ml-1 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] normal-case text-zinc-500">B</span>
              </h2>
              <label className="flex items-center gap-3 text-xs font-medium text-zinc-300">
                Color
                <input
                  type="color"
                  value={brushColor}
                  onChange={(e) => setBrushColor(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-800"
                  aria-label="Brush color"
                />
                <span className="font-mono text-zinc-500">{brushColor}</span>
              </label>
              <SliderRow label="Size" value={brushSize} display={`${brushSize}px`} min={1} max={200} step={1} onChange={setBrushSize} />
              <SliderRow label="Opacity" value={brushOpacity} display={`${brushOpacity}%`} min={1} max={100} step={1} onChange={setBrushOpacity} />
              <p className="text-xs leading-relaxed text-zinc-500">
                Paints on the selected image layer
                {selected && selected.type === "image" ? ` (“${selected.name}”)` : ""}. If a
                text or shape layer is selected, a new transparent paint layer is
                created automatically.
              </p>
            </div>
          )}

          {tool === "eraser" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Eraser <span className="ml-1 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] normal-case text-zinc-500">E</span>
              </h2>
              <SliderRow label="Size" value={eraserSize} display={`${eraserSize}px`} min={1} max={300} step={1} onChange={setEraserSize} />
              <SliderRow label="Opacity" value={eraserOpacity} display={`${eraserOpacity}%`} min={1} max={100} step={1} onChange={setEraserOpacity} />
              <p className="text-xs leading-relaxed text-zinc-500">
                Erases to transparency on the selected image layer. Each stroke
                is one undo step.
              </p>
            </div>
          )}

          {tool === "clone" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Clone stamp <span className="ml-1 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] normal-case text-zinc-500">S</span>
              </h2>
              <p className="rounded-xl bg-zinc-800/70 px-3 py-2 text-xs text-zinc-400">
                Paints on image layer:{" "}
                <span className="font-semibold text-zinc-200">{cloneTarget?.name ?? "none"}</span>
                {cloneSourceRef.current ? (
                  <span className="text-green-400"> · source set</span>
                ) : (
                  <span className="text-amber-400"> · no source yet</span>
                )}
              </p>
              <div className="flex gap-2">
                {(
                  [
                    { id: "clone", label: "Clone" },
                    { id: "heal", label: "Heal" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCloneMode(m.id)}
                    className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      cloneMode === m.id
                        ? "bg-violet-600 text-white"
                        : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <SliderRow label="Brush size" value={cloneSize} display={`${cloneSize}px`} min={4} max={300} step={1} onChange={setCloneSize} />
              <p className="text-xs leading-relaxed text-zinc-500">
                Alt+click (Option+click on Mac) on the photo to pick the clone
                source — a green marker shows it — then paint over the area you
                want to cover. Each stroke is one undo step.
              </p>
              <p className="text-xs leading-relaxed text-zinc-500">
                Heal paints the same cloned pixels with soft feathered edges so
                the patch blends in. It does not synthesize texture — for clean
                results, pick a source close to the area you are fixing.
              </p>
            </div>
          )}

          {tool === "text" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Text <span className="ml-1 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] normal-case text-zinc-500">T</span>
              </h2>
              {selected && selected.type === "text" ? (
                <>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-zinc-300">
                      Text — “{selected.name}”
                    </span>
                    <input
                      type="text"
                      value={selected.content}
                      onChange={(e) => {
                        selected.content = e.target.value;
                        bump();
                      }}
                      onBlur={() => pushHistory()}
                      placeholder="Type something…"
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-violet-500"
                    />
                  </label>
                  <SliderRow
                    label="Size"
                    value={selected.size}
                    display={`${Math.round(selected.size)}px`}
                    min={8}
                    max={400}
                    step={1}
                    onChange={(v) => {
                      selected.size = v;
                      bump();
                    }}
                    onCommit={() => pushHistory()}
                  />
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                      Color
                      <input
                        type="color"
                        value={selected.color}
                        onChange={(e) => {
                          selected.color = e.target.value;
                          pushHistory();
                          bump();
                        }}
                        className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-800"
                        aria-label="Text color"
                      />
                    </label>
                    <label className="flex-1">
                      <span className="mb-1 block text-xs font-medium text-zinc-300">Font</span>
                      <select
                        value={selected.font}
                        onChange={(e) => {
                          selected.font = e.target.value;
                          pushHistory();
                          bump();
                        }}
                        className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500"
                      >
                        {FONTS.map((f) => (
                          <option key={f.label} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteLayer(selected.id)}
                    className="w-full rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-zinc-700"
                  >
                    Delete this text layer
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs leading-relaxed text-zinc-500">
                    Click anywhere on the photo to place a new text layer, then
                    drag it with the Move tool. Select a text layer in the Layers
                    panel to edit it.
                  </p>
                  <button
                    type="button"
                    onClick={() => addTextLayer()}
                    className="w-full rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
                  >
                    Add text layer
                  </button>
                </>
              )}
            </div>
          )}

          {tool === "adjust" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Adjustments
              </h2>
              {adjustLayer ? (
                <>
                  <p className="rounded-xl bg-zinc-800/70 px-3 py-2 text-xs text-zinc-400">
                    Applies to image layer:{" "}
                    <span className="font-semibold text-zinc-200">{adjustLayer.name}</span>
                  </p>
                  {ADJUST_CONTROLS.map((c) => (
                    <SliderRow
                      key={c.key}
                      label={c.label}
                      value={adjustLayer.adjustments[c.key]}
                      display={`${adjustLayer.adjustments[c.key]}${c.unit}`}
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      onChange={(v) => {
                        adjustLayer.adjustments[c.key] = v;
                        bump();
                      }}
                      onCommit={() => pushHistory()}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      adjustLayer.adjustments = { ...DEFAULT_ADJUSTMENTS };
                      pushHistory();
                      bump();
                    }}
                    className="w-full rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700"
                  >
                    Reset adjustments
                  </button>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-zinc-500">
                  Select an image layer to adjust it.
                </p>
              )}
              <p className="text-xs leading-relaxed text-zinc-500">
                Adjustments are non-destructive — they apply to the selected
                image layer only and are baked in on export.
              </p>
            </div>
          )}

          {tool === "filters" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Preset filters
              </h2>
              {adjustLayer ? (
                <>
                  <p className="rounded-xl bg-zinc-800/70 px-3 py-2 text-xs text-zinc-400">
                    Applies to image layer:{" "}
                    <span className="font-semibold text-zinc-200">{adjustLayer.name}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {FILTER_PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          adjustLayer.adjustments = { ...p.adjustments };
                          pushHistory();
                          bump();
                        }}
                        className={`rounded-xl border p-3 text-left transition ${
                          activePreset?.name === p.name
                            ? "border-violet-500 bg-violet-600/20"
                            : "border-zinc-700 bg-zinc-800 hover:border-zinc-500"
                        }`}
                      >
                        <span className="block text-sm font-bold text-zinc-100">{p.name}</span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-zinc-400">
                          {p.description}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-zinc-500">
                  Select an image layer to filter it.
                </p>
              )}
              <p className="text-xs leading-relaxed text-zinc-500">
                Presets set the adjustment sliders on the selected image layer —
                fine-tune them under the Adjust tab afterwards.
              </p>
            </div>
          )}

          {tool === "effects" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Effects
              </h2>
              {effectsLayer && effectsLayer.type === "image" ? (
                <>
                  <p className="rounded-xl bg-zinc-800/70 px-3 py-2 text-xs text-zinc-400">
                    Editing image layer:{" "}
                    <span className="font-semibold text-zinc-200">{effectsLayer.name}</span>
                  </p>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                    Vignette
                  </h3>
                  <SliderRow
                    label="Strength"
                    value={vigStrength}
                    display={`${Math.round(vigStrength)}%`}
                    min={0}
                    max={100}
                    step={1}
                    onChange={(v) => {
                      setVigStrength(v);
                      reapplyEffects(v, vigFeather, tsCenter, tsWidth, tsBlur);
                    }}
                  />
                  <SliderRow
                    label="Feather"
                    value={vigFeather}
                    display={`${Math.round(vigFeather)}%`}
                    min={0}
                    max={100}
                    step={1}
                    onChange={(v) => {
                      setVigFeather(v);
                      reapplyEffects(vigStrength, v, tsCenter, tsWidth, tsBlur);
                    }}
                  />
                  <h3 className="pt-1 text-xs font-bold uppercase tracking-widest text-zinc-500">
                    Tilt-shift
                  </h3>
                  <SliderRow
                    label="Focus position"
                    value={tsCenter}
                    display={`${Math.round(tsCenter)}%`}
                    min={0}
                    max={100}
                    step={1}
                    onChange={(v) => {
                      setTsCenter(v);
                      reapplyEffects(vigStrength, vigFeather, v, tsWidth, tsBlur);
                    }}
                  />
                  <SliderRow
                    label="Focus band width"
                    value={tsWidth}
                    display={`${Math.round(tsWidth)}%`}
                    min={5}
                    max={100}
                    step={1}
                    onChange={(v) => {
                      setTsWidth(v);
                      reapplyEffects(vigStrength, vigFeather, tsCenter, v, tsBlur);
                    }}
                  />
                  <SliderRow
                    label="Blur outside band"
                    value={tsBlur}
                    display={`${Math.round(tsBlur)}px`}
                    min={0}
                    max={30}
                    step={1}
                    onChange={(v) => {
                      setTsBlur(v);
                      reapplyEffects(vigStrength, vigFeather, tsCenter, tsWidth, v);
                    }}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={applyEffectsCommit}
                      className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={cancelEffects}
                      className="rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-500">
                    Tilt-shift keeps a horizontal band sharp and blurs the rest
                    for a miniature look. Effects bake into the layer — Apply
                    keeps them, Cancel discards. Switching tools applies pending
                    changes.
                  </p>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-zinc-500">
                  Select an image layer to add effects.
                </p>
              )}
            </div>
          )}

          {tool === "levels" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Levels
              </h2>
              {levelsLayer && levelsLayer.type === "image" ? (
                <>
                  <p className="rounded-xl bg-zinc-800/70 px-3 py-2 text-xs text-zinc-400">
                    Editing image layer:{" "}
                    <span className="font-semibold text-zinc-200">{levelsLayer.name}</span>
                  </p>
                  <SliderRow
                    label="Shadows"
                    value={lvSh}
                    display={`${Math.round(lvSh)}`}
                    min={0}
                    max={255}
                    step={1}
                    onChange={(v) => {
                      setLvSh(v);
                      reapplyLevels(v, lvGamma, lvHi);
                    }}
                  />
                  <SliderRow
                    label="Midtones"
                    value={lvGamma}
                    display={lvGamma.toFixed(2)}
                    min={0.1}
                    max={3}
                    step={0.05}
                    onChange={(v) => {
                      setLvGamma(v);
                      reapplyLevels(lvSh, v, lvHi);
                    }}
                  />
                  <SliderRow
                    label="Highlights"
                    value={lvHi}
                    display={`${Math.round(lvHi)}`}
                    min={0}
                    max={255}
                    step={1}
                    onChange={(v) => {
                      setLvHi(v);
                      reapplyLevels(lvSh, lvGamma, v);
                    }}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={applyLevelsCommit}
                      className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={cancelLevels}
                      className="rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-500">
                    Shadows clips dark tones, Highlights clips bright tones,
                    Midtones shifts the gamma curve. Switching tools applies
                    pending changes.
                  </p>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-zinc-500">
                  Select an image layer to edit its levels.
                </p>
              )}
            </div>
          )}

          {tool === "curves" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Curves
              </h2>
              {curvesLayer && curvesLayer.type === "image" ? (
                <>
                  <p className="rounded-xl bg-zinc-800/70 px-3 py-2 text-xs text-zinc-400">
                    Editing image layer:{" "}
                    <span className="font-semibold text-zinc-200">{curvesLayer.name}</span>
                  </p>
                  <div className="flex gap-2">
                    {(
                      [
                        { id: "master", label: "Master" },
                        { id: "r", label: "Red" },
                        { id: "g", label: "Green" },
                        { id: "b", label: "Blue" },
                      ] as { id: CurveChannel; label: string }[]
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCurveChannel(c.id)}
                        className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                          curveChannel === c.id
                            ? "bg-violet-600 text-white"
                            : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <CurveEditor
                    points={curvePoints[curveChannel]}
                    channel={curveChannel}
                    onChange={(pts) => {
                      const next = { ...curvePoints, [curveChannel]: pts };
                      setCurvePoints(next);
                      reapplyCurves(next);
                    }}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...curvePoints, [curveChannel]: identityCurve() };
                        setCurvePoints(next);
                        reapplyCurves(next);
                      }}
                      className="flex-1 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    >
                      Reset channel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = freshCurveSet();
                        setCurvePoints(next);
                        reapplyCurves(next);
                      }}
                      className="flex-1 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    >
                      Reset all
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={applyCurvesCommit}
                      className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={cancelCurves}
                      className="rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-500">
                    Click the line to add a point, drag points to reshape the
                    tone curve, double-click a point to remove it. Curves bake
                    into the layer — Apply keeps them, Cancel discards.
                    Switching tools applies pending changes.
                  </p>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-zinc-500">
                  Select an image layer to edit its curves.
                </p>
              )}
            </div>
          )}

          {tool === "crop" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Crop <span className="ml-1 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] normal-case text-zinc-500">C</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                {ASPECTS.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => applyAspectAndFix(a.ratio)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      aspect === a.ratio
                        ? "bg-violet-600 text-white"
                        : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-zinc-500">
                Drag on the photo to draw a crop area. Drag inside it to move it.
                Crop applies to every layer.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={applyCrop}
                  disabled={!cropRect || cropRect.w < 1 || cropRect.h < 1}
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition enabled:hover:bg-violet-500 disabled:opacity-40"
                >
                  Apply crop
                </button>
                <button
                  type="button"
                  onClick={() => setCropRect(null)}
                  className="rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {tool === "perspective" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Perspective crop
              </h2>
              <p className="text-xs leading-relaxed text-zinc-500">
                Drag the four corner handles to outline the area you want to
                straighten — e.g. a photo of a document or screen taken at an
                angle. The quad is projectively warped into a rectangle.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">Output width (px)</span>
                  <input
                    type="number"
                    min={1}
                    max={4000}
                    value={perspW || ""}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      setPerspW(w);
                      if (perspLock && w > 0 && perspW > 0 && perspH > 0) {
                        setPerspH(Math.round((w * perspH) / perspW));
                      }
                    }}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">Output height (px)</span>
                  <input
                    type="number"
                    min={1}
                    max={4000}
                    value={perspH || ""}
                    onChange={(e) => {
                      const h = Number(e.target.value);
                      setPerspH(h);
                      if (perspLock && h > 0 && perspW > 0 && perspH > 0) {
                        setPerspW(Math.round((h * perspW) / perspH));
                      }
                    }}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500"
                  />
                </label>
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={perspLock}
                  onChange={(e) => setPerspLock(e.target.checked)}
                  className="h-4 w-4 accent-violet-500"
                />
                Match output size to the quad shape
              </label>
              {perspError && (
                <p role="alert" className="rounded-xl bg-red-950 px-3.5 py-2 text-xs font-medium text-red-300">
                  {perspError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={applyPerspective}
                  disabled={perspBusy || !perspQuad}
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition enabled:hover:bg-violet-500 disabled:opacity-40"
                >
                  {perspBusy ? "Warping…" : "Apply perspective crop"}
                </button>
                <button
                  type="button"
                  onClick={enterPerspective}
                  disabled={perspBusy}
                  className="rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-40"
                >
                  Reset
                </button>
              </div>
              <p className="text-xs leading-relaxed text-zinc-500">
                Warps every image layer through a true projective transform;
                text and shape layers are repositioned to match. One undo step.
                Large photos may take a moment.
              </p>
            </div>
          )}

          {tool === "rotate" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Rotate & flip
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => rotate(-1)}
                  className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700"
                >
                  ⟲ Rotate left
                </button>
                <button
                  type="button"
                  onClick={() => rotate(1)}
                  className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700"
                >
                  ⟳ Rotate right
                </button>
                <button
                  type="button"
                  onClick={() => flip(true)}
                  className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700"
                >
                  ⇄ Flip horizontal
                </button>
                <button
                  type="button"
                  onClick={() => flip(false)}
                  className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700"
                >
                  ⇅ Flip vertical
                </button>
              </div>
              <p className="text-xs leading-relaxed text-zinc-500">
                Rotates and flips every layer together. Each is a separate undo step.
              </p>
            </div>
          )}

          {tool === "resize" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Resize
              </h2>
              <p className="font-mono text-xs text-zinc-500">
                Current: {dims.w} × {dims.h}px
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">Width (px)</span>
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={resizeW || ""}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      setResizeW(w);
                      if (lockAspect && w > 0 && docRef.current.w > 0) {
                        setResizeH(Math.round((w * docRef.current.h) / docRef.current.w));
                      }
                    }}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">Height (px)</span>
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={resizeH || ""}
                    onChange={(e) => {
                      const h = Number(e.target.value);
                      setResizeH(h);
                      if (lockAspect && h > 0 && docRef.current.h > 0) {
                        setResizeW(Math.round((h * docRef.current.w) / docRef.current.h));
                      }
                    }}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500"
                  />
                </label>
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(e) => setLockAspect(e.target.checked)}
                  className="h-4 w-4 accent-violet-500"
                />
                Lock aspect ratio
              </label>
              <SliderRow
                label="Scale"
                value={resizePct}
                display={`${resizePct}%`}
                min={1}
                max={200}
                step={1}
                onChange={(v) => {
                  setResizePct(v);
                  setResizeW(Math.round((docRef.current.w * v) / 100));
                  setResizeH(Math.round((docRef.current.h * v) / 100));
                }}
              />
              {resizeError && (
                <p role="alert" className="rounded-xl bg-red-950 px-3.5 py-2 text-xs font-medium text-red-300">
                  {resizeError}
                </p>
              )}
              <button
                type="button"
                onClick={applyResize}
                className="w-full rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
              >
                Apply resize
              </button>
              <p className="text-xs leading-relaxed text-zinc-500">
                Resize resamples every layer — images, text and shapes scale together.
              </p>
            </div>
          )}

          {tool === "batch" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Batch resize & export
              </h2>
              <p className="text-xs leading-relaxed text-zinc-500">
                Queue up photos, pick one resize rule, and export them all —
                each downloads as its own file. Nothing is uploaded.
              </p>
              <button
                type="button"
                onClick={() => batchInputRef.current?.click()}
                className="w-full rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500"
              >
                Add images ({batchItems.length} queued)
              </button>
              <input
                ref={batchInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addBatchFiles(e.target.files);
                  e.target.value = "";
                }}
                aria-hidden
                tabIndex={-1}
              />
              {batchItems.length > 0 && (
                <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                  {batchItems.map((item) => {
                    const d = calcResizeDimensions(item.w, item.h, batchOptions());
                    return (
                      <li
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-800/50 px-2.5 py-2"
                      >
                        <img
                          src={item.url}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-lg bg-black/60 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-zinc-100">{item.name}</p>
                          <p className="font-mono text-[10px] text-zinc-500">
                            {item.w}×{item.h} → {d.w}×{d.h}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeBatchItem(item.id)}
                          className="rounded-lg px-2 py-1 text-sm text-zinc-500 transition hover:bg-zinc-700 hover:text-red-300"
                          title="Remove from queue"
                          aria-label={`Remove ${item.name} from queue`}
                        >
                          ✕
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="space-y-2">
                {(
                  [
                    { id: "percent", label: "Scale by percentage" },
                    { id: "maxdim", label: "Fit within max dimension" },
                    { id: "exact", label: "Exact size (W×H)" },
                  ] as { id: BatchResizeMode; label: string }[]
                ).map((m) => (
                  <label key={m.id} className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300">
                    <input
                      type="radio"
                      name="batch-mode"
                      checked={batchMode === m.id}
                      onChange={() => setBatchMode(m.id)}
                      className="h-4 w-4 accent-violet-500"
                    />
                    {m.label}
                  </label>
                ))}
              </div>
              {batchMode === "percent" && (
                <SliderRow label="Scale" value={batchPercent} display={`${batchPercent}%`} min={1} max={200} step={1} onChange={setBatchPercent} />
              )}
              {batchMode === "maxdim" && (
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">Max dimension (px)</span>
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={batchMaxDim || ""}
                    onChange={(e) => setBatchMaxDim(Number(e.target.value))}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500"
                  />
                </label>
              )}
              {batchMode === "exact" && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-zinc-300">Width (px)</span>
                      <input
                        type="number"
                        min={1}
                        max={8000}
                        value={batchExactW || ""}
                        onChange={(e) => setBatchExactW(Number(e.target.value))}
                        className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-zinc-300">Height (px)</span>
                      <input
                        type="number"
                        min={1}
                        max={8000}
                        value={batchExactH || ""}
                        onChange={(e) => setBatchExactH(Number(e.target.value))}
                        className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500"
                      />
                    </label>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300">
                    <input
                      type="checkbox"
                      checked={batchLock}
                      onChange={(e) => setBatchLock(e.target.checked)}
                      className="h-4 w-4 accent-violet-500"
                    />
                    Keep aspect ratio (fit inside)
                  </label>
                </>
              )}
              <div className="flex gap-2">
                {(
                  [
                    { id: "jpeg", label: "JPG" },
                    { id: "png", label: "PNG" },
                    { id: "webp", label: "WebP" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBatchFormat(f.id)}
                    className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      batchFormat === f.id
                        ? "bg-violet-600 text-white"
                        : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {batchFormat !== "png" && (
                <SliderRow
                  label="JPG / WebP quality"
                  value={jpgQuality}
                  display={`${Math.round(jpgQuality * 100)}%`}
                  min={0.5}
                  max={1}
                  step={0.05}
                  onChange={setJpgQuality}
                />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={exportBatch}
                  disabled={batchBusy || batchItems.length === 0}
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition enabled:hover:bg-violet-500 disabled:opacity-40"
                >
                  {batchBusy ? "Exporting…" : `Export ${batchItems.length} image${batchItems.length === 1 ? "" : "s"}`}
                </button>
                <button
                  type="button"
                  onClick={clearBatch}
                  disabled={batchItems.length === 0}
                  className="rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
              <p className="text-xs leading-relaxed text-zinc-500">
                Files download one after another — your browser may ask for
                permission to download multiple files. Allow it once and the
                rest follow.
              </p>
            </div>
          )}

          {tool === "export" && (
            <div className={panelClass}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Export
              </h2>
              <p className="font-mono text-xs text-zinc-500">
                {dims.w} × {dims.h}px · flattens all visible layers
              </p>
              <SliderRow
                label="JPG / WebP quality"
                value={jpgQuality}
                display={`${Math.round(jpgQuality * 100)}%`}
                min={0.5}
                max={1}
                step={0.05}
                onChange={setJpgQuality}
              />
              <button
                type="button"
                onClick={() => exportImage("png")}
                className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-violet-500"
              >
                Download PNG
              </button>
              <button
                type="button"
                onClick={() => exportImage("jpeg")}
                className="w-full rounded-xl bg-zinc-800 px-4 py-3 text-sm font-bold text-zinc-100 transition hover:bg-zinc-700"
              >
                Download JPG
              </button>
              <button
                type="button"
                onClick={() => exportImage("webp")}
                className="w-full rounded-xl bg-zinc-800 px-4 py-3 text-sm font-bold text-zinc-100 transition hover:bg-zinc-700"
              >
                Download WebP
              </button>
              <p className="text-xs leading-relaxed text-zinc-500">
                PNG is lossless and best for graphics; JPG is smaller and best
                for photos; WebP is smaller still and keeps transparency. No
                watermarks, ever.
              </p>
            </div>
          )}

          {/* ---------------- Layers panel ---------------- */}
          <div className="mt-6 border-t border-zinc-800 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                Layers
              </h2>
              <span className="font-mono text-[11px] text-zinc-500">
                {layersRef.current.length}
              </span>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => addImageInputRef.current?.click()}
                className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                title="Upload an image as a new layer"
              >
                ＋ Image
              </button>
              <button
                type="button"
                onClick={() => addTextLayer()}
                className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                title="Add a text layer"
              >
                ＋ Text
              </button>
              <select
                value={shapeKind}
                onChange={(e) => setShapeKind(e.target.value as ShapeKind)}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1.5 text-xs font-semibold text-zinc-200 outline-none focus:border-violet-500"
                aria-label="Shape kind"
                title="Shape kind"
              >
                <option value="rect">Rectangle</option>
                <option value="ellipse">Ellipse</option>
                <option value="line">Line</option>
              </select>
              <input
                type="color"
                value={shapeFill}
                onChange={(e) => setShapeFill(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-800"
                aria-label="Shape color"
                title="Shape color"
              />
              <button
                type="button"
                onClick={addShapeLayer}
                className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                title="Add a shape layer"
              >
                ＋ Shape
              </button>
              <input
                ref={addImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) addImageLayer(f);
                  e.target.value = "";
                }}
                aria-hidden
                tabIndex={-1}
              />
            </div>

            <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
              {[...layersRef.current].reverse().map((layer) => {
                const isSel = layer.id === selId;
                const renaming = renamingId === layer.id;
                return (
                  <li
                    key={layer.id}
                    onClick={() => handleSelectLayer(layer.id)}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-2 transition ${
                      isSel
                        ? "border-violet-500 bg-violet-600/15"
                        : "border-zinc-800 bg-zinc-800/50 hover:border-zinc-600"
                    }`}
                  >
                    <LayerThumb layer={layer} version={uiVersion} />
                    <div className="min-w-0 flex-1">
                      {renaming ? (
                        <input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={() => {
                            renameLayer(layer.id, renameValue);
                            setRenamingId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              renameLayer(layer.id, renameValue);
                              setRenamingId(null);
                            } else if (e.key === "Escape") {
                              setRenamingId(null);
                            }
                            e.stopPropagation();
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full rounded-md border border-violet-500 bg-zinc-900 px-1.5 py-0.5 text-xs font-semibold text-zinc-100 outline-none"
                          aria-label="Layer name"
                        />
                      ) : (
                        <p
                          className="truncate text-xs font-semibold text-zinc-100"
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setRenamingId(layer.id);
                            setRenameValue(layer.name);
                          }}
                          title="Double-click to rename"
                        >
                          {layer.name}
                        </p>
                      )}
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-zinc-500">
                        {layer.type}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleVisible(layer.id);
                      }}
                      className={`rounded-lg px-2 py-1 text-sm transition ${
                        layer.visible ? "text-zinc-200 hover:bg-zinc-700" : "text-zinc-600 hover:bg-zinc-700"
                      }`}
                      title={layer.visible ? "Hide layer" : "Show layer"}
                      aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                    >
                      {layer.visible ? "👁" : "🚫"}
                    </button>
                  </li>
                );
              })}
            </ul>

            {selected && (
              <div className="mt-3 space-y-3 rounded-xl border border-zinc-800 bg-zinc-800/40 p-3.5">
                <p className="truncate text-xs font-bold text-zinc-200">
                  {selected.name}
                  <span className="ml-2 font-mono text-[10px] font-normal uppercase text-zinc-500">
                    {selected.type}
                  </span>
                </p>
                <SliderRow
                  label="Opacity"
                  value={selected.opacity}
                  display={`${Math.round(selected.opacity)}%`}
                  min={0}
                  max={100}
                  step={1}
                  onChange={(v) => setLayerOpacity(selected.id, v, false)}
                  onCommit={() => pushHistory()}
                />
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-zinc-300">Blend mode</span>
                  <select
                    value={selected.blendMode}
                    onChange={(e) => setLayerBlend(selected.id, e.target.value as Layer["blendMode"])}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500"
                  >
                    {BLEND_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => duplicateLayer(selected.id)}
                    className="rounded-lg bg-zinc-800 px-2 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    title="Duplicate layer"
                  >
                    ⧉ Dup
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayer(selected.id, 1)}
                    className="rounded-lg bg-zinc-800 px-2 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    title="Move layer up"
                  >
                    ▲ Up
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayer(selected.id, -1)}
                    className="rounded-lg bg-zinc-800 px-2 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
                    title="Move layer down"
                  >
                    ▼ Down
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLayer(selected.id)}
                    disabled={layersRef.current.length <= 1}
                    className="rounded-lg bg-zinc-800 px-2 py-2 text-xs font-semibold text-red-300 transition hover:bg-zinc-700 disabled:opacity-40"
                    title="Delete layer"
                  >
                    🗑 Del
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      <p className="mx-auto w-full max-w-6xl px-4 pb-8 text-center text-xs text-zinc-500 sm:px-6">
        Tip: V / B / E / S / T / C switch tools · Del removes the selected layer ·
        Ctrl+Z / Ctrl+Shift+Z (or ⌘Z / ⌘⇧Z on Mac) for undo & redo · Your photo
        never leaves this device.
      </p>
    </div>
  );
}
