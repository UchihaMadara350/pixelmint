"use client";

import { useRef, useState } from "react";
import { buildPdf, type PdfPageSize } from "@/lib/tools/pdf";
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

interface Item {
  id: number;
  name: string;
  img: HTMLImageElement;
  url: string;
}

let nextId = 1;

export default function ImageToPdfTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [pageSize, setPageSize] = useState<PdfPageSize>("a4");
  const [marginMm, setMarginMm] = useState(10);
  const [quality, setQuality] = useState(0.9);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  const onFiles = async (files: File[]) => {
    setError(null);
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) {
      setError("Please choose image files (JPG, PNG or WebP).");
      return;
    }
    for (const file of images) {
      try {
        const img = await loadImageFile(file);
        const item: Item = {
          id: nextId++,
          name: file.name,
          img,
          url: URL.createObjectURL(file),
        };
        setItems((prev) => [...prev, item]);
      } catch {
        setError(`Could not read ${file.name} — it was skipped.`);
      }
    }
  };

  const move = (id: number, dir: -1 | 1) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const remove = (id: number) => {
    const item = itemsRef.current.find((x) => x.id === id);
    if (item) URL.revokeObjectURL(item.url);
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const convert = async () => {
    if (items.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const pdfImages = [];
      for (const item of items) {
        // Cap at 2480px (A4 @300dpi-ish) to keep the PDF a sane size.
        const scale = Math.min(1, 2480 / Math.max(item.img.width, item.img.height));
        const w = Math.max(1, Math.round(item.img.width * scale));
        const h = Math.max(1, Math.round(item.img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(item.img, 0, 0, w, h);
        const blob = await canvasToBlob(canvas, "image/jpeg", quality);
        pdfImages.push({
          jpeg: new Uint8Array(await blob.arrayBuffer()),
          width: w,
          height: h,
        });
      }
      const pdf = buildPdf(pdfImages, {
        pageSize,
        marginPt: (marginMm / 25.4) * 72,
      });
      downloadBlob(
        new Blob([pdf.buffer as ArrayBuffer], { type: "application/pdf" }),
        items.length === 1 ? "pixelmint-image.pdf" : "pixelmint-images.pdf"
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "PDF conversion failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cardClass}>
      <ImageDrop
        onFiles={onFiles}
        multiple
        title="Drag & drop images to convert to PDF"
        hint="Add as many as you like — each image becomes one page, in order"
      />
      <ErrorNote error={error} />

      {items.length > 0 && (
        <>
          <ul className="mt-6 space-y-2">
            {items.map((item, i) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-white object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    Page {i + 1} · {item.name}
                  </p>
                  <p className="font-mono text-xs text-slate-500">
                    {item.img.width} × {item.img.height}px
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => move(item.id, -1)} disabled={i === 0} className="rounded-lg px-2 py-1 text-sm text-slate-600 transition hover:bg-white disabled:opacity-30" aria-label={`Move ${item.name} up`}>↑</button>
                  <button type="button" onClick={() => move(item.id, 1)} disabled={i === items.length - 1} className="rounded-lg px-2 py-1 text-sm text-slate-600 transition hover:bg-white disabled:opacity-30" aria-label={`Move ${item.name} down`}>↓</button>
                  <button type="button" onClick={() => remove(item.id)} className="rounded-lg px-2 py-1 text-sm text-slate-500 transition hover:bg-white hover:text-red-600" aria-label={`Remove ${item.name}`}>✕</button>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <div>
              <span className={labelClass}>Page size</span>
              <div className="flex flex-col gap-2">
                {(
                  [
                    { id: "a4", label: "A4 (auto orientation)" },
                    { id: "letter", label: "US Letter (auto orientation)" },
                    { id: "fit", label: "Fit page to image" },
                  ] as { id: PdfPageSize; label: string }[]
                ).map((o) => (
                  <label key={o.id} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                    <input
                      type="radio"
                      name="pdf-page-size"
                      checked={pageSize === o.id}
                      onChange={() => setPageSize(o.id)}
                      className="h-4 w-4 accent-violet-600"
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </div>
            <Slider
              label="Margin"
              value={marginMm}
              display={pageSize === "fit" ? "—" : `${marginMm} mm`}
              min={0}
              max={30}
              onChange={setMarginMm}
            />
            <Slider
              label="Image quality"
              value={quality}
              display={`${Math.round(quality * 100)}%`}
              min={0.5}
              max={1}
              step={0.05}
              onChange={setQuality}
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className={btnPrimary} onClick={convert} disabled={busy}>
              {busy
                ? "Building PDF…"
                : `Convert ${items.length} image${items.length === 1 ? "" : "s"} to PDF`}
            </button>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => {
                items.forEach((i) => URL.revokeObjectURL(i.url));
                setItems([]);
              }}
            >
              Clear all
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Images are embedded as JPEG (transparency becomes white) and capped at
            2480px on the long side to keep the file size reasonable. The PDF is built
            entirely in your browser.
          </p>
        </>
      )}
    </div>
  );
}
