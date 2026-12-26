"use client";

import { useEffect, useRef, useState } from "react";
import {
  clampPan,
  cornerRadius,
  coverScale,
  sourceRect,
  type AvatarShape,
} from "@/lib/tools/avatar";
import {
  ErrorNote,
  ImageDrop,
  Slider,
  btnPrimary,
  btnSecondary,
  cardClass,
  canvasToBlob,
  downloadBlob,
  labelClass,
  loadImageFile,
} from "./shared";

const VIEW = 360; // preview viewport (square, CSS px; canvas is 2x for sharpness)

export default function AvatarTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [shape, setShape] = useState<AvatarShape>("circle");
  const [roundedPct, setRoundedPct] = useState(22);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [outSize, setOutSize] = useState(512);
  const [bg, setBg] = useState<"transparent" | "white" | "custom">("transparent");
  const [bgColor, setBgColor] = useState("#7c3aed");
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null);

  const centeredPan = (image: HTMLImageElement, z: number) => {
    const scale = coverScale(image.width, image.height, VIEW) * z;
    return clampPan(
      (VIEW - image.width * scale) / 2,
      (VIEW - image.height * scale) / 2,
      image.width,
      image.height,
      VIEW,
      z
    );
  };

  const draw = (canvas: HTMLCanvasElement, size: number, forExport: boolean) => {
    if (!img) return;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, size, size);
    const radius = cornerRadius(shape, size, roundedPct);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radius);
    ctx.clip();
    if (forExport && bg !== "transparent") {
      ctx.fillStyle = bg === "white" ? "#ffffff" : bgColor;
      ctx.fillRect(0, 0, size, size);
    }
    const src = sourceRect(pan.x, pan.y, img.width, img.height, VIEW, zoom);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, src.sx, src.sy, src.size, src.size, 0, 0, size, size);
    ctx.restore();
    if (!forExport) {
      ctx.strokeStyle = "rgba(124,58,237,0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(1, 1, size - 2, size - 2, radius);
      ctx.stroke();
    }
  };

  useEffect(() => {
    if (canvasRef.current && img) draw(canvasRef.current, VIEW * 2, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, shape, roundedPct, zoom, pan]);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const image = await loadImageFile(file);
      setImg(image);
      setZoom(1);
      setPan(centeredPan(image, 1));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.");
    }
  };

  const changeZoom = (z: number) => {
    if (!img) return;
    // Keep the viewport center fixed while zooming.
    const oldScale = coverScale(img.width, img.height, VIEW) * zoom;
    const newScale = coverScale(img.width, img.height, VIEW) * z;
    const cx = (VIEW / 2 - pan.x) / oldScale;
    const cy = (VIEW / 2 - pan.y) / oldScale;
    setZoom(z);
    setPan(
      clampPan(VIEW / 2 - cx * newScale, VIEW / 2 - cy * newScale, img.width, img.height, VIEW, z)
    );
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || !img) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const factor = VIEW / rect.width;
    setPan(
      clampPan(
        d.px + (e.clientX - d.sx) * factor,
        d.py + (e.clientY - d.sy) * factor,
        img.width,
        img.height,
        VIEW,
        zoom
      )
    );
  };

  const download = async () => {
    if (!img) return;
    const canvas = document.createElement("canvas");
    draw(canvas, outSize, true);
    const blob = await canvasToBlob(canvas, "image/png");
    downloadBlob(blob, `avatar-${shape}-${outSize}x${outSize}.png`);
  };

  return (
    <div className={cardClass}>
      {!img ? (
        <ImageDrop onFiles={onFiles} title="Drag & drop a photo for your avatar" />
      ) : (
        <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-2">
            <canvas
              ref={canvasRef}
              width={VIEW * 2}
              height={VIEW * 2}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={() => (dragRef.current = null)}
              onPointerCancel={() => (dragRef.current = null)}
              className="h-[300px] w-[300px] cursor-move touch-none rounded-2xl bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] bg-[length:16px_16px] sm:h-[360px] sm:w-[360px]"
              aria-label="Avatar preview — drag to reposition"
            />
            <p className="text-xs text-slate-400">Drag the photo to position it</p>
          </div>

          <div className="space-y-5">
            <div>
              <span className={labelClass}>Shape</span>
              <div className="flex gap-2">
                {(
                  [
                    { id: "circle", label: "Circle" },
                    { id: "rounded", label: "Rounded corners" },
                    { id: "square", label: "Square" },
                  ] as { id: AvatarShape; label: string }[]
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setShape(o.id)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                      shape === o.id ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            {shape === "rounded" && (
              <Slider
                label="Corner radius"
                value={roundedPct}
                display={`${roundedPct}%`}
                min={2}
                max={50}
                onChange={setRoundedPct}
              />
            )}
            <Slider
              label="Zoom"
              value={zoom}
              display={`${zoom.toFixed(2)}×`}
              min={1}
              max={3}
              step={0.01}
              onChange={changeZoom}
            />

            <div>
              <span className={labelClass}>Output size</span>
              <div className="flex gap-2">
                {[256, 512, 1024].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setOutSize(s)}
                    className={`rounded-lg px-3.5 py-2 font-mono text-sm font-semibold transition ${
                      outSize === s ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {s}×{s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className={labelClass}>Corners</span>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "transparent", label: "Transparent" },
                    { id: "white", label: "White" },
                    { id: "custom", label: "Color" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setBg(o.id)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                      bg === o.id ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
                {bg === "custom" && (
                  <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300" aria-label="Corner color" />
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                Transparent corners (PNG) look right on any background — best for
                profile pictures and logos.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" className={btnPrimary} onClick={download}>
                Download avatar PNG
              </button>
              <button type="button" className={btnSecondary} onClick={() => setImg(null)}>
                New photo
              </button>
            </div>
          </div>
        </div>
      )}
      <ErrorNote error={error} />
    </div>
  );
}
