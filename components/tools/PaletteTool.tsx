"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  extractPalette,
  paletteToCss,
  paletteToJson,
  rgbToHsl,
  type PaletteColor,
} from "@/lib/tools/palette";
import {
  ErrorNote,
  ImageDrop,
  Slider,
  btnSecondary,
  cardClass,
  downloadBlob,
  loadImageFile,
} from "./shared";

export default function PaletteTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [count, setCount] = useState(6);
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const pixelsRef = useRef<Uint8ClampedArray | null>(null);

  const recompute = useCallback((n: number) => {
    if (pixelsRef.current) setPalette(extractPalette(pixelsRef.current, n));
  }, []);

  useEffect(() => {
    recompute(count);
  }, [count, recompute]);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const image = await loadImageFile(file);
      // Downscale to ≤160px for sampling — plenty for dominant colors.
      const scale = Math.min(1, 160 / Math.max(image.width, image.height));
      const w = Math.max(1, Math.round(image.width * scale));
      const h = Math.max(1, Math.round(image.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0, w, h);
      pixelsRef.current = ctx.getImageData(0, 0, w, h).data;
      setImg(image);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      recompute(count);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.");
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setError("Copy failed — your browser blocked clipboard access. The codes are shown on each swatch.");
    }
  };

  const downloadSwatches = () => {
    if (!palette.length) return;
    const sw = 240, sh = 320;
    const canvas = document.createElement("canvas");
    canvas.width = sw * palette.length;
    canvas.height = sh;
    const ctx = canvas.getContext("2d")!;
    palette.forEach((c, i) => {
      ctx.fillStyle = c.hex;
      ctx.fillRect(i * sw, 0, sw, sh - 64);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(i * sw, sh - 64, sw, 64);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 26px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(c.hex, i * sw + sw / 2, sh - 24);
    });
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, "pixelmint-palette.png");
    }, "image/png");
  };

  return (
    <div className={cardClass}>
      <ImageDrop onFiles={onFiles} title="Drag & drop an image to extract its colors" />
      <ErrorNote error={error} />

      {img && previewUrl && (
        <div className="mt-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Source image"
              className="max-h-52 w-full rounded-2xl bg-slate-100 object-contain sm:w-64"
            />
            <div className="flex-1">
              <Slider
                label="Number of colors"
                value={count}
                display={String(count)}
                min={2}
                max={12}
                onChange={setCount}
              />
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Colors are found with median-cut quantization on a downscaled copy,
                sorted by how much of the image each one covers. Click a swatch to
                copy its HEX code.
              </p>
            </div>
          </div>

          <div
            className="mt-6 grid gap-3"
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(140px, 1fr))` }}
          >
            {palette.map((c) => {
              const hsl = rgbToHsl(c.r, c.g, c.b);
              const dark = hsl.l < 55;
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => copy(c.hex)}
                  className="overflow-hidden rounded-2xl border border-slate-200 text-left shadow-sm transition hover:shadow-md"
                  title={`Copy ${c.hex}`}
                >
                  <span
                    className="flex h-24 items-end p-2.5"
                    style={{ backgroundColor: c.hex }}
                  >
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                        dark ? "bg-black/25 text-white" : "bg-white/60 text-slate-800"
                      }`}
                    >
                      {Math.round(c.share * 100)}%
                    </span>
                  </span>
                  <span className="block bg-white p-3">
                    <span className="block font-mono text-sm font-bold text-slate-900">
                      {copied === c.hex ? "Copied ✓" : c.hex}
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] text-slate-500">
                      rgb({c.r}, {c.g}, {c.b})
                    </span>
                    <span className="block font-mono text-[11px] text-slate-500">
                      hsl({hsl.h}, {hsl.s}%, {hsl.l}%)
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className={btnSecondary} onClick={() => copy(paletteToCss(palette))}>
              {copied?.startsWith(":root") ? "CSS copied ✓" : "Copy as CSS variables"}
            </button>
            <button
              type="button"
              className={btnSecondary}
              onClick={() =>
                downloadBlob(new Blob([paletteToJson(palette)], { type: "application/json" }), "palette.json")
              }
            >
              Download JSON
            </button>
            <button type="button" className={btnSecondary} onClick={downloadSwatches}>
              Download swatch PNG
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
