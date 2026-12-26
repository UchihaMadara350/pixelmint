"use client";

import { useEffect, useRef, useState } from "react";
import { boxBlurRegion, pixelateRegion, type Region } from "@/lib/tools/blur";
import {
  ErrorNote,
  ImageDrop,
  Slider,
  baseName,
  btnPrimary,
  btnSecondary,
  cardClass,
  canvasToBlob,
  downloadBlob,
  loadImageFile,
} from "./shared";

type Mode = "pixelate" | "blur";

export default function BlurTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [name, setName] = useState("photo");
  const [mode, setMode] = useState<Mode>("pixelate");
  const [strength, setStrength] = useState(24);
  const [regions, setRegions] = useState<Region[]>([]);
  const [draft, setDraft] = useState<Region | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ sx: number; sy: number } | null>(null);

  const render = () => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    if (canvas.width !== img.width || canvas.height !== img.height) {
      canvas.width = img.width;
      canvas.height = img.height;
    }
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    if (regions.length > 0) {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (const r of regions) {
        if (mode === "pixelate") {
          pixelateRegion(imageData.data, canvas.width, canvas.height, r, strength);
        } else {
          boxBlurRegion(imageData.data, canvas.width, canvas.height, r, Math.max(2, Math.round(strength / 2)));
        }
      }
      ctx.putImageData(imageData, 0, 0);
    }
    if (draft && draft.w > 2 && draft.h > 2) {
      ctx.save();
      ctx.strokeStyle = "#8b5cf6";
      ctx.lineWidth = Math.max(2, canvas.width / 400);
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(draft.x, draft.y, draft.w, draft.h);
      ctx.fillStyle = "rgba(139,92,246,0.15)";
      ctx.fillRect(draft.x, draft.y, draft.w, draft.h);
      ctx.restore();
    }
  };

  useEffect(render, [img, regions, draft, mode, strength]);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const image = await loadImageFile(file);
      // Cap working size so blur stays fast; plenty for sharing.
      const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
      if (scale < 1) {
        const c = document.createElement("canvas");
        c.width = Math.round(image.width * scale);
        c.height = Math.round(image.height * scale);
        c.getContext("2d")!.drawImage(image, 0, 0, c.width, c.height);
        const capped = new Image();
        capped.src = c.toDataURL("image/png");
        await capped.decode();
        setImg(capped);
      } else {
        setImg(image);
      }
      setName(baseName(file.name));
      setRegions([]);
      setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.");
    }
  };

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pos(e);
    dragRef.current = { sx: p.x, sy: p.y };
    setDraft({ x: p.x, y: p.y, w: 0, h: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const p = pos(e);
    setDraft({
      x: Math.min(d.sx, p.x),
      y: Math.min(d.sy, p.y),
      w: Math.abs(p.x - d.sx),
      h: Math.abs(p.y - d.sy),
    });
  };
  const onUp = () => {
    if (draft && draft.w > 4 && draft.h > 4) {
      setRegions((prev) => [...prev, { ...draft }]);
    }
    setDraft(null);
    dragRef.current = null;
  };

  const download = async (format: "png" | "jpeg") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Re-render without the draft outline before export.
    setDraft(null);
    render();
    const blob = await canvasToBlob(
      canvas,
      format === "png" ? "image/png" : "image/jpeg",
      format === "jpeg" ? 0.92 : undefined
    );
    downloadBlob(blob, `${name}-blurred.${format === "png" ? "png" : "jpg"}`);
  };

  return (
    <div className={cardClass}>
      {!img ? (
        <ImageDrop onFiles={onFiles} title="Drag & drop a photo to blur parts of it" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2">
              {(
                [
                  { id: "pixelate", label: "Pixelate" },
                  { id: "blur", label: "Blur" },
                ] as { id: Mode; label: string }[]
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setMode(o.id)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    mode === o.id ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="min-w-48 flex-1">
              <Slider
                label={mode === "pixelate" ? "Pixel size" : "Blur strength"}
                value={strength}
                display={`${strength}px`}
                min={4}
                max={80}
                onChange={setStrength}
              />
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-600">
            Drag a box over each face, plate or detail you want to hide.{" "}
            <span className="font-semibold text-slate-900">
              {regions.length} region{regions.length === 1 ? "" : "s"} marked.
            </span>
          </p>

          <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <canvas
              ref={canvasRef}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              className="mx-auto block max-h-[65vh] max-w-full cursor-crosshair"
              style={{ touchAction: "none" }}
              aria-label="Photo — drag to mark regions to blur"
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className={btnPrimary} onClick={() => download("png")} disabled={regions.length === 0}>
              Download PNG
            </button>
            <button type="button" className={btnSecondary} onClick={() => download("jpeg")} disabled={regions.length === 0}>
              Download JPG
            </button>
            <button type="button" className={btnSecondary} onClick={() => setRegions((p) => p.slice(0, -1))} disabled={regions.length === 0}>
              Undo last region
            </button>
            <button type="button" className={btnSecondary} onClick={() => setRegions([])} disabled={regions.length === 0}>
              Clear regions
            </button>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => {
                setImg(null);
                setRegions([]);
              }}
            >
              New photo
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Pixelate is the safer choice for hiding text and faces — heavy pixelation
            cannot be reversed. A light blur can sometimes be sharpened back, so use a
            high strength for anything sensitive.
          </p>
        </>
      )}
      <ErrorNote error={error} />
    </div>
  );
}
