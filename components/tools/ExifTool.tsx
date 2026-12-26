"use client";

import { useState } from "react";
import { parseExif, stripMetadata, type ExifReport } from "@/lib/tools/exif";
import {
  ErrorNote,
  ImageDrop,
  baseName,
  btnPrimary,
  btnSecondary,
  cardClass,
  downloadBlob,
} from "./shared";

interface Loaded {
  file: File;
  bytes: Uint8Array;
  report: ExifReport;
  previewUrl: string;
}

export default function ExifTool() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stripped, setStripped] = useState<string[] | null>(null);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setStripped(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const report = parseExif(bytes);
      if (report.format === "unknown") {
        setError("That file is not a JPEG or PNG. EXIF data lives mainly in camera JPEGs — try a photo straight from a phone or camera.");
        return;
      }
      setLoaded((prev) => {
        if (prev) URL.revokeObjectURL(prev.previewUrl);
        return { file, bytes, report, previewUrl: URL.createObjectURL(file) };
      });
    } catch {
      setError("Could not read that file. Try a different photo.");
    }
  };

  const strip = () => {
    if (!loaded) return;
    try {
      const { bytes, removed } = stripMetadata(loaded.bytes);
      const ext = loaded.report.format === "png" ? "png" : "jpg";
      downloadBlob(
        new Blob([bytes.buffer as ArrayBuffer], {
          type: loaded.report.format === "png" ? "image/png" : "image/jpeg",
        }),
        `${baseName(loaded.file.name)}-no-metadata.${ext}`
      );
      setStripped(removed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not strip metadata.");
    }
  };

  const { report } = loaded ?? { report: null };

  return (
    <div className={cardClass}>
      <ImageDrop
        onFiles={onFiles}
        accept="image/jpeg,image/png"
        title="Drag & drop a photo to inspect its EXIF data"
        hint="JPEG or PNG · read locally in your browser, never uploaded"
      />
      <ErrorNote error={error} />

      {loaded && report && (
        <div className="mt-6">
          <div className="flex flex-col gap-5 sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={loaded.previewUrl}
              alt="Your photo"
              className="h-40 w-full shrink-0 rounded-2xl bg-slate-100 object-cover sm:w-52"
            />
            <div className="min-w-0 text-sm leading-relaxed text-slate-600">
              <p className="truncate font-bold text-slate-900">{loaded.file.name}</p>
              <p>
                {report.format.toUpperCase()}
                {report.width && report.height
                  ? ` · ${report.width} × ${report.height}px`
                  : ""}
                {` · ${(loaded.file.size / 1024).toFixed(0)} KB`}
              </p>
              <p className="mt-2">
                {report.metadataParts.length > 0 ? (
                  <>
                    Metadata found:{" "}
                    <span className="font-semibold text-amber-700">
                      {report.metadataParts.join(", ")}
                    </span>
                  </>
                ) : (
                  <span className="font-semibold text-emerald-700">
                    No metadata segments found — this photo is already clean.
                  </span>
                )}
              </p>
              {report.gps && (
                <p className="mt-2 rounded-xl bg-amber-50 px-3.5 py-2.5 font-medium text-amber-800">
                  ⚠ This photo contains GPS coordinates ({report.gps.lat.toFixed(5)},{" "}
                  {report.gps.lon.toFixed(5)}) — anyone you send it to can see where it
                  was taken.{" "}
                  <a
                    className="font-semibold underline"
                    href={`https://www.openstreetmap.org/?mlat=${report.gps.lat}&mlon=${report.gps.lon}#map=15/${report.gps.lat}/${report.gps.lon}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View on map
                  </a>
                </p>
              )}
            </div>
          </div>

          {report.fields.length > 0 ? (
            <dl className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
              {report.fields.map((f, i) => (
                <div
                  key={`${f.label}-${i}`}
                  className={`flex flex-col gap-0.5 px-4 py-2.5 text-sm sm:flex-row sm:gap-4 ${
                    i % 2 ? "bg-slate-50" : "bg-white"
                  }`}
                >
                  <dt className="w-44 shrink-0 font-semibold text-slate-700">{f.label}</dt>
                  <dd className="break-words text-slate-600">{f.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-6 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              No readable EXIF fields in this file. Screenshots, downloads and images
              already shared through social apps usually have their EXIF stripped.
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className={btnPrimary} onClick={strip}>
              Download copy without metadata
            </button>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => {
                URL.revokeObjectURL(loaded.previewUrl);
                setLoaded(null);
                setStripped(null);
              }}
            >
              Inspect another photo
            </button>
          </div>
          {stripped !== null && (
            <p className="mt-3 text-sm font-medium text-emerald-700" role="status">
              {stripped.length > 0
                ? `Done — removed ${stripped.join(", ")}. The image data itself was copied byte-for-byte, so quality is identical.`
                : "Done — there was no metadata to remove, so the copy is identical to the original."}
            </p>
          )}
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Removal is lossless: metadata segments are cut out of the file without
            re-encoding the picture. The ICC color profile (if any) is kept so colors
            stay accurate.
          </p>
        </div>
      )}
    </div>
  );
}
