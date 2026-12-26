"use client";

import { useRef, useState } from "react";

interface DropzoneProps {
  onFile: (file: File) => void;
  error: string | null;
}

const ACCEPT = "image/jpeg,image/png,image/webp";

export default function Dropzone({ onFile, error }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a photo to edit"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-16 text-center transition sm:py-24 ${
          dragging
            ? "border-violet-500 bg-violet-50"
            : "border-zinc-700 bg-zinc-900 hover:border-violet-500 hover:bg-zinc-900/70"
        }`}
      >
        <div
          aria-hidden
          className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-3xl"
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </div>
        <p className="mt-5 text-lg font-bold text-zinc-100">
          {dragging ? "Drop it — let's edit" : "Drag & drop a photo here"}
        </p>
        <p className="mt-2 text-sm text-zinc-400">
          or{" "}
          <span className="font-semibold text-violet-400 underline underline-offset-2">
            browse your device
          </span>
        </p>
        <p className="mt-4 text-xs text-zinc-500">
          JPG, PNG or WebP · processed on your device, never uploaded
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-950 px-4 py-2 text-sm font-medium text-red-300">
            {error}
          </p>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
