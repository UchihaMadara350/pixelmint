"use client";

import { useEffect, useRef, useState } from "react";
import { fitMemeFontSize } from "@/lib/tools/meme";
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
  inputClass,
  labelClass,
  loadImageFile,
} from "./shared";

const FONT = (size: number) =>
  `${size}px Impact, "Arial Black", "Franklin Gothic Heavy", sans-serif`;

export default function MemeTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [name, setName] = useState("meme");
  const [top, setTop] = useState("ONE DOES NOT SIMPLY");
  const [bottom, setBottom] = useState("MAKE A MEME WITHOUT PIXELMINT");
  const [uppercase, setUppercase] = useState(true);
  const [sizePct, setSizePct] = useState(100);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = (canvas: HTMLCanvasElement) => {
    if (!img) return;
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const measure = (text: string, size: number) => {
      ctx.font = FONT(size);
      return ctx.measureText(text).width;
    };
    const drawCaption = (raw: string, anchor: "top" | "bottom") => {
      const text = (uppercase ? raw.toUpperCase() : raw).trim();
      if (!text) return;
      const maxWidth = img.width * 0.94;
      const start = (img.width / 9) * (sizePct / 100);
      const { fontSize, lines } = fitMemeFontSize(
        text,
        maxWidth,
        img.height * 0.32,
        start,
        measure
      );
      ctx.font = FONT(fontSize);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = Math.max(2, fontSize / 9);
      ctx.fillStyle = "#ffffff";
      const lineH = fontSize * 1.15;
      const pad = img.height * 0.02;
      lines.forEach((line, i) => {
        const y =
          anchor === "top"
            ? pad + i * lineH
            : img.height - pad - lines.length * lineH + i * lineH;
        ctx.strokeText(line, img.width / 2, y);
        ctx.fillText(line, img.width / 2, y);
      });
    };
    drawCaption(top, "top");
    drawCaption(bottom, "bottom");
  };

  useEffect(() => {
    if (canvasRef.current && img) draw(canvasRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, top, bottom, uppercase, sizePct]);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const image = await loadImageFile(file);
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.");
    }
  };

  const download = async (format: "png" | "jpeg") => {
    if (!img) return;
    const canvas = document.createElement("canvas");
    draw(canvas);
    const blob = await canvasToBlob(
      canvas,
      format === "png" ? "image/png" : "image/jpeg",
      format === "jpeg" ? 0.92 : undefined
    );
    downloadBlob(blob, `${name}-meme.${format === "png" ? "png" : "jpg"}`);
  };

  return (
    <div className={cardClass}>
      {!img ? (
        <ImageDrop onFiles={onFiles} title="Drag & drop an image to meme it" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <canvas
              ref={canvasRef}
              className="mx-auto block max-h-[65vh] max-w-full"
              aria-label="Meme preview"
            />
          </div>
          <div className="space-y-5">
            <label className="block">
              <span className={labelClass}>Top text</span>
              <input className={inputClass} value={top} onChange={(e) => setTop(e.target.value)} placeholder="Top caption" />
            </label>
            <label className="block">
              <span className={labelClass}>Bottom text</span>
              <input className={inputClass} value={bottom} onChange={(e) => setBottom(e.target.value)} placeholder="Bottom caption" />
            </label>
            <Slider label="Text size" value={sizePct} display={`${sizePct}%`} min={40} max={160} onChange={setSizePct} />
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={uppercase}
                onChange={(e) => setUppercase(e.target.checked)}
                className="h-4 w-4 accent-violet-600"
              />
              ALL CAPS (classic meme style)
            </label>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" className={btnPrimary} onClick={() => download("png")}>
                Download PNG
              </button>
              <button type="button" className={btnSecondary} onClick={() => download("jpeg")}>
                JPG
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => setImg(null)}
              >
                New image
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Text auto-fits: long captions wrap and shrink so they never run off the
              image. No watermark, ever.
            </p>
          </div>
        </div>
      )}
      <ErrorNote error={error} />
    </div>
  );
}
