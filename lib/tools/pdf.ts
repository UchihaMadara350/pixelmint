/**
 * Minimal PDF writer that embeds JPEG images (DCTDecode) — one image
 * per page. DOM-free and unit-tested (xref offsets are verified).
 * The tool re-encodes each source image to JPEG via canvas first.
 */

export type PdfPageSize = "a4" | "letter" | "fit";

export interface PdfImage {
  jpeg: Uint8Array;
  width: number;
  height: number;
}

export interface PdfOptions {
  pageSize: PdfPageSize;
  /** Margin in PDF points (1/72 inch). Ignored for "fit". */
  marginPt: number;
}

export const PAGE_SIZES: Record<"a4" | "letter", { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};

/** Fit an image inside a box, centered, preserving aspect ratio. */
export function fitRect(
  imgW: number,
  imgH: number,
  boxW: number,
  boxH: number
): { x: number; y: number; w: number; h: number } {
  const scale = Math.min(boxW / imgW, boxH / imgH);
  const w = imgW * scale;
  const h = imgH * scale;
  return { x: (boxW - w) / 2, y: (boxH - h) / 2, w, h };
}

const enc = new TextEncoder();
const num = (v: number) => {
  const s = v.toFixed(2).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
};

export function buildPdf(images: PdfImage[], opts: PdfOptions): Uint8Array {
  if (images.length === 0) throw new Error("No images supplied.");
  const margin = Math.max(0, Math.min(144, opts.marginPt || 0));

  // Object layout: 1=Catalog, 2=Pages, then per image: Page, Content, Image.
  const objects: (Uint8Array | string)[][] = [];
  const pageObjNums = images.map((_, i) => 3 + i * 3);

  objects.push([
    `<< /Type /Catalog /Pages 2 0 R >>`,
  ]);
  objects.push([
    `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${images.length} >>`,
  ]);

  images.forEach((img, i) => {
    const pageNum = pageObjNums[i];
    const contentNum = pageNum + 1;
    const imageNum = pageNum + 2;

    let pageW: number, pageH: number, draw: { x: number; y: number; w: number; h: number };
    if (opts.pageSize === "fit") {
      // Page exactly the image size at 72dpi, capped to a sane sheet.
      const cap = 2000;
      const scale = Math.min(1, cap / Math.max(img.width, img.height));
      pageW = img.width * scale;
      pageH = img.height * scale;
      draw = { x: 0, y: 0, w: pageW, h: pageH };
    } else {
      const sheet = PAGE_SIZES[opts.pageSize];
      // Auto orientation: landscape images get a landscape page.
      const landscape = img.width > img.height;
      pageW = landscape ? sheet.h : sheet.w;
      pageH = landscape ? sheet.w : sheet.h;
      const inner = fitRect(img.width, img.height, pageW - margin * 2, pageH - margin * 2);
      draw = { x: inner.x + margin, y: inner.y + margin, w: inner.w, h: inner.h };
    }

    objects.push([
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(pageW)} ${num(pageH)}] ` +
        `/Resources << /XObject << /Im${i} ${imageNum} 0 R >> >> /Contents ${contentNum} 0 R >>`,
    ]);
    const content =
      `q ${num(draw.w)} 0 0 ${num(draw.h)} ${num(draw.x)} ${num(draw.y)} cm /Im${i} Do Q\n`;
    objects.push([`<< /Length ${enc.encode(content).length} >>\nstream\n`, content, `endstream`]);
    objects.push([
      `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpeg.length} >>\nstream\n`,
      img.jpeg,
      `\nendstream`,
    ]);
  });

  // Serialize with a correct xref table.
  const chunks: Uint8Array[] = [];
  let length = 0;
  const push = (part: Uint8Array | string) => {
    const bytes = typeof part === "string" ? enc.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };

  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
  const offsets: number[] = [];
  objects.forEach((parts, i) => {
    offsets.push(length);
    push(`${i + 1} 0 obj\n`);
    for (const part of parts) push(part);
    push("\nendobj\n");
  });
  const xrefStart = length;
  push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  for (const off of offsets) {
    push(`${String(off).padStart(10, "0")} 00000 n \n`);
  }
  push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  );

  const out = new Uint8Array(length);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}
