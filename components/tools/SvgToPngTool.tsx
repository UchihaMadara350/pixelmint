"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { parseSvgSize, svgWithSize } from "@/lib/tools/svg";
import {
  ErrorNote,
  ImageDrop,
  Slider,
  baseName,
  btnPrimary,
  cardClass,
  canvasToBlob,
  downloadBlob,
  inputClass,
  labelClass,
} from "./shared";

const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8b5cf6"/>
      <stop offset="1" stop-color="#d946ef"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="92" height="92" rx="20" fill="url(#g)"/>
  <text x="50" y="66" font-family="Arial, sans-serif" font-size="44" font-weight="800" fill="#ffffff" text-anchor="middle">Px</text>
</svg>`;

type Bg = "transparent" | "white" | "custom";
type Fmt = "png" | "jpeg" | "webp";

export default function SvgToPngTool() {
  const [svgText, setSvgText] = useState(SAMPLE);
  const [fileName, setFileName] = useState("image");
  const [scale, setScale] = useState(4);
  const [bg, setBg] = useState<Bg>("transparent");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [format, setFormat] = useState<Fmt>("png");
  const [error, setError] = useState<string | null>(null);
  const [previewOk, setPreviewOk] = useState(true);
  const previewRef = useRef<HTMLDivElement>(null);

  const intrinsic = useMemo(() => parseSvgSize(svgText), [svgText]);
  const outW = intrinsic ? Math.min(8000, intrinsic.width * scale) : 0;
  const outH = intrinsic ? Math.min(8000, intrinsic.height * scale) : 0;

  // Live preview via blob URL (SVG in <img> cannot run scripts).
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      el.replaceChildren(img);
      img.style.maxWidth = "100%";
      img.style.maxHeight = "260px";
      setPreviewOk(true);
    };
    img.onerror = () => setPreviewOk(false);
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [svgText]);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    const text = await file.text();
    if (!/<svg\b/i.test(text)) {
      setError("That file does not contain SVG markup. Choose an .svg file, or paste SVG code below.");
      return;
    }
    setSvgText(text);
    setFileName(baseName(file.name));
  };

  const convert = async () => {
    setError(null);
    if (!intrinsic) {
      setError("Could not determine the SVG size — add width/height attributes or a viewBox to the <svg> tag.");
      return;
    }
    try {
      const sized = svgWithSize(svgText, outW, outH);
      const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("The SVG could not be rendered. Check the markup for errors (external images/fonts inside SVG are not loaded)."));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d")!;
      const effectiveBg = format === "jpeg" && bg === "transparent" ? "white" : bg;
      if (effectiveBg === "white") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, outW, outH);
      } else if (effectiveBg === "custom") {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, outW, outH);
      }
      ctx.drawImage(img, 0, 0, outW, outH);
      URL.revokeObjectURL(url);
      const ext = format === "jpeg" ? "jpg" : format;
      const blob = await canvasToBlob(
        canvas,
        format === "png" ? "image/png" : format === "jpeg" ? "image/jpeg" : "image/webp",
        format === "png" ? undefined : 0.92
      );
      downloadBlob(blob, `${fileName}-${outW}x${outH}.${ext}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Conversion failed.");
    }
  };

  return (
    <div className={cardClass}>
      <ImageDrop
        onFiles={onFiles}
        accept=".svg,image/svg+xml"
        title="Drag & drop an .svg file"
        hint="…or paste SVG code below · converted locally, never uploaded"
      />
      <ErrorNote error={error} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <label className="block">
          <span className={labelClass}>SVG code</span>
          <textarea
            className={`${inputClass} h-64 font-mono text-xs leading-relaxed`}
            value={svgText}
            onChange={(e) => setSvgText(e.target.value)}
            spellCheck={false}
            aria-label="SVG code"
          />
        </label>
        <div>
          <span className={labelClass}>Preview</span>
          <div
            ref={previewRef}
            className="flex h-64 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] bg-[length:16px_16px] p-4"
          />
          {!previewOk && (
            <p className="mt-2 text-sm font-medium text-red-600">
              This SVG does not render — check the markup.
            </p>
          )}
          <p className="mt-2 font-mono text-xs text-slate-500">
            {intrinsic
              ? `Intrinsic size ${intrinsic.width} × ${intrinsic.height}px → output ${outW} × ${outH}px`
              : "No intrinsic size found (add width/height or viewBox)"}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        <Slider label="Scale" value={scale} display={`${scale}×`} min={1} max={16} onChange={setScale} />
        <div>
          <span className={labelClass}>Background</span>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "transparent", label: "Transparent" },
                { id: "white", label: "White" },
                { id: "custom", label: "Custom" },
              ] as { id: Bg; label: string }[]
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setBg(o.id)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  bg === o.id ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {o.label}
              </button>
            ))}
            {bg === "custom" && (
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300" aria-label="Background color" />
            )}
          </div>
        </div>
        <div>
          <span className={labelClass}>Format</span>
          <div className="flex gap-2">
            {(
              [
                { id: "png", label: "PNG" },
                { id: "jpeg", label: "JPG" },
                { id: "webp", label: "WebP" },
              ] as { id: Fmt; label: string }[]
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setFormat(o.id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  format === o.id ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button type="button" className={`${btnPrimary} mt-6`} onClick={convert} disabled={!intrinsic}>
        Download {format.toUpperCase()} ({outW} × {outH})
      </button>
      <p className="mt-3 text-xs leading-relaxed text-slate-400">
        SVG is vector, so scaling up stays perfectly sharp — export at 4× or more for
        retina screens and print. JPG has no transparency, so a transparent background
        becomes white. External fonts/images referenced by the SVG are not loaded.
      </p>
    </div>
  );
}
