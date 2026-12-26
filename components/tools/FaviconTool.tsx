"use client";

import { useEffect, useRef, useState } from "react";
import {
  FAVICON_PNG_SIZES,
  ICO_SIZES,
  buildIco,
  faviconFileName,
  faviconHtmlSnippet,
  webManifest,
} from "@/lib/tools/favicon";
import {
  ErrorNote,
  ImageDrop,
  btnPrimary,
  btnSecondary,
  cardClass,
  canvasToBlob,
  downloadBlob,
  inputClass,
  labelClass,
  loadImageFile,
} from "./shared";

type Source =
  | { kind: "image"; img: HTMLImageElement; name: string }
  | { kind: "letter" };

export default function FaviconTool() {
  const [source, setSource] = useState<Source>({ kind: "letter" });
  const [letter, setLetter] = useState("P");
  const [bg, setBg] = useState("#7c3aed");
  const [fg, setFg] = useState("#ffffff");
  const [rounded, setRounded] = useState(true);
  const [siteName, setSiteName] = useState("My Site");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const previewRef = useRef<HTMLCanvasElement>(null);

  const drawIcon = (canvas: HTMLCanvasElement, size: number) => {
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, size, size);
    if (source.kind === "image") {
      // Cover-crop the source into the square.
      const img = source.img;
      const side = Math.min(img.width, img.height);
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size
      );
    } else {
      const radius = rounded ? size * 0.22 : 0;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(0, 0, size, size, radius);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = `800 ${Math.round(size * 0.62)}px Arial, Helvetica, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((letter.trim() || "P").slice(0, 2), size / 2, size / 2 + size * 0.03);
    }
  };

  useEffect(() => {
    if (previewRef.current) drawIcon(previewRef.current, 192);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, letter, bg, fg, rounded]);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const img = await loadImageFile(file);
      if (Math.min(img.width, img.height) < 64) {
        setError("That image is very small — icons will look blurry at large sizes. A square image of at least 512×512 works best.");
      }
      setSource({ kind: "image", img, name: file.name });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.");
    }
  };

  const pngAt = async (size: number): Promise<Blob> => {
    const canvas = document.createElement("canvas");
    drawIcon(canvas, size);
    return canvasToBlob(canvas, "image/png");
  };

  const downloadPng = async (size: number) => {
    downloadBlob(await pngAt(size), faviconFileName(size));
  };

  const downloadIco = async () => {
    try {
      const entries = await Promise.all(
        ICO_SIZES.map(async (size) => ({
          size,
          png: new Uint8Array(await (await pngAt(size)).arrayBuffer()),
        }))
      );
      downloadBlob(
        new Blob([buildIco(entries).buffer as ArrayBuffer], { type: "image/x-icon" }),
        "favicon.ico"
      );
    } catch {
      setError("Could not build the .ico file in this browser.");
    }
  };

  const downloadAll = async () => {
    // Sequential downloads (browsers may ask permission once).
    await downloadIco();
    for (const size of [16, 32, 180, 192, 512]) {
      await new Promise((r) => setTimeout(r, 300));
      await downloadPng(size);
    }
    await new Promise((r) => setTimeout(r, 300));
    downloadBlob(
      new Blob([webManifest(siteName, bg)], { type: "application/manifest+json" }),
      "site.webmanifest"
    );
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(faviconHtmlSnippet());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Copy failed — select the snippet text and copy it manually.");
    }
  };

  return (
    <div className={cardClass}>
      <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-3">
          <canvas
            ref={previewRef}
            width={192}
            height={192}
            className="h-32 w-32 rounded-2xl border border-slate-200 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] bg-[length:16px_16px]"
            aria-label="Favicon preview"
          />
          <div className="flex items-end gap-3" aria-hidden>
            {[48, 32, 16].map((s) => (
              <PreviewIcon key={s} size={s} draw={drawIcon} deps={[source, letter, bg, fg, rounded]} />
            ))}
          </div>
          <p className="text-xs text-slate-400">Preview at 48 / 32 / 16px</p>
        </div>

        <div>
          <div className="flex gap-2" role="tablist" aria-label="Icon source">
            {(
              [
                { id: "letter", label: "Letter / emoji" },
                { id: "image", label: "From image" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={source.kind === t.id}
                onClick={() => {
                  if (t.id === "letter") setSource({ kind: "letter" });
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  source.kind === t.id
                    ? "bg-violet-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {source.kind === "letter" ? (
            <div className="mt-5 grid grid-cols-2 gap-4">
              <label className="block">
                <span className={labelClass}>Letter(s)</span>
                <input
                  className={inputClass}
                  value={letter}
                  maxLength={2}
                  onChange={(e) => setLetter(e.target.value)}
                  aria-label="Favicon letter"
                />
              </label>
              <label className="flex items-end gap-2.5 pb-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={rounded}
                  onChange={(e) => setRounded(e.target.checked)}
                  className="h-4 w-4 accent-violet-600"
                />
                Rounded corners
              </label>
              <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                Background
                <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300" aria-label="Background color" />
                <span className="font-mono text-xs text-slate-500">{bg}</span>
              </label>
              <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                Letter color
                <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300" aria-label="Letter color" />
                <span className="font-mono text-xs text-slate-500">{fg}</span>
              </label>
            </div>
          ) : (
            <div className="mt-5">
              <p className="text-sm text-slate-600">
                Using <span className="font-semibold text-slate-900">{source.name}</span> —
                center-cropped to a square. Drop another image below to replace it, or
                switch back to a letter.
              </p>
              <div className="mt-3">
                <ImageDrop onFiles={onFiles} title="Replace with another image" hint="Square images work best (512×512 or larger)" />
              </div>
            </div>
          )}

          {source.kind === "letter" && (
            <div className="mt-5">
              <ImageDrop onFiles={onFiles} title="…or drop an image / logo instead" hint="Square images work best (512×512 or larger)" />
            </div>
          )}
        </div>
      </div>

      <ErrorNote error={error} />

      <div className="mt-7 border-t border-slate-100 pt-6">
        <label className="block max-w-sm">
          <span className={labelClass}>Site name (for the web manifest)</span>
          <input className={inputClass} value={siteName} onChange={(e) => setSiteName(e.target.value)} />
        </label>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className={btnPrimary} onClick={downloadAll}>
            Download full favicon pack
          </button>
          <button type="button" className={btnSecondary} onClick={downloadIco}>
            favicon.ico only
          </button>
          <button
            type="button"
            className={btnSecondary}
            onClick={() =>
              downloadBlob(
                new Blob([webManifest(siteName, bg)], { type: "application/manifest+json" }),
                "site.webmanifest"
              )
            }
          >
            site.webmanifest
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          The pack downloads favicon.ico (16+32+48px), PNG icons (16, 32, 180
          apple-touch, 192 and 512 android-chrome) and site.webmanifest, one file at a
          time. Your browser may ask permission for multiple downloads — allow it once.
        </p>

        <h3 className="mt-6 text-sm font-bold text-slate-900">Individual PNG sizes</h3>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {FAVICON_PNG_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => downloadPng(size)}
              className="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-700 transition hover:bg-violet-100 hover:text-violet-800"
            >
              {size}×{size}
            </button>
          ))}
        </div>

        <h3 className="mt-6 text-sm font-bold text-slate-900">
          Paste this into your site&apos;s &lt;head&gt;
        </h3>
        <div className="relative mt-2.5">
          <pre className="overflow-x-auto rounded-2xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {faviconHtmlSnippet()}
          </pre>
          <button
            type="button"
            onClick={copySnippet}
            className="absolute right-3 top-3 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PreviewIcon({
  size,
  draw,
  deps,
}: {
  size: number;
  draw: (canvas: HTMLCanvasElement, size: number) => void;
  deps: unknown[];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) draw(ref.current, size);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="rounded border border-slate-200"
      aria-hidden
    />
  );
}
