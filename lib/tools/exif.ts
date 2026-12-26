/**
 * EXIF / metadata parsing and lossless stripping for JPEG and PNG.
 * DOM-free and unit-tested. Stripping removes metadata segments/chunks
 * byte-for-byte — image pixels are never re-encoded, so quality is
 * untouched.
 */

export interface ExifField {
  label: string;
  value: string;
}

export interface ExifReport {
  format: "jpeg" | "png" | "unknown";
  fields: ExifField[];
  gps: { lat: number; lon: number } | null;
  /** Names of metadata segments/chunks present (e.g. "EXIF", "XMP", "tEXt"). */
  metadataParts: string[];
  width: number | null;
  height: number | null;
}

const ascii = (bytes: Uint8Array, start: number, len: number): string => {
  let s = "";
  for (let i = 0; i < len && start + i < bytes.length; i++) {
    const c = bytes[start + i];
    if (c === 0) break;
    s += String.fromCharCode(c);
  }
  return s.trim();
};

/* ---------------- JPEG segment walk ---------------- */

interface JpegSegment {
  marker: number;
  start: number; // offset of 0xFF
  end: number; // offset just past segment
  dataStart: number;
  dataLen: number;
}

function jpegSegments(bytes: Uint8Array): JpegSegment[] | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const segs: JpegSegment[] = [];
  let pos = 2;
  while (pos + 3 < bytes.length) {
    if (bytes[pos] !== 0xff) break;
    let marker = bytes[pos + 1];
    // Skip padding 0xFF bytes.
    let p = pos;
    while (marker === 0xff && p + 2 < bytes.length) {
      p++;
      marker = bytes[p + 1];
    }
    if (marker === 0xd9) break; // EOI
    if (marker === 0xda) {
      // SOS: scan data follows until EOI — record rest as one segment.
      segs.push({ marker, start: p, end: bytes.length, dataStart: p + 2, dataLen: bytes.length - p - 2 });
      break;
    }
    if (marker >= 0xd0 && marker <= 0xd7) {
      pos = p + 2;
      continue;
    }
    const len = (bytes[p + 2] << 8) | bytes[p + 3];
    if (len < 2 || p + 2 + len > bytes.length) break;
    segs.push({
      marker,
      start: p,
      end: p + 2 + len,
      dataStart: p + 4,
      dataLen: len - 2,
    });
    pos = p + 2 + len;
  }
  return segs;
}

function jpegPartName(bytes: Uint8Array, seg: JpegSegment): string | null {
  const d = seg.dataStart;
  if (seg.marker === 0xe1) {
    if (ascii(bytes, d, 4) === "Exif") return "EXIF";
    if (ascii(bytes, d, 28).startsWith("http://ns.adobe.com/xap/1.0/")) return "XMP";
    return "APP1 metadata";
  }
  if (seg.marker === 0xe2) return "ICC color profile";
  if (seg.marker === 0xed) return "Photoshop IRB";
  if (seg.marker === 0xee) return "Adobe APP14";
  if (seg.marker === 0xfe) return "JPEG comment";
  if (seg.marker >= 0xe3 && seg.marker <= 0xef) return `APP${seg.marker - 0xe0} metadata`;
  return null;
}

/** Segments safe to drop for privacy without touching pixels or color. */
function isStrippableJpeg(name: string | null): boolean {
  // Keep APP0 (JFIF), APP2 (ICC — color accuracy), APP14 (Adobe color transform).
  return (
    name === "EXIF" ||
    name === "XMP" ||
    name === "Photoshop IRB" ||
    name === "JPEG comment" ||
    (name !== null && name.endsWith("metadata"))
  );
}

/* ---------------- TIFF / EXIF parsing ---------------- */

const TYPE_SIZES: Record<number, number> = {
  1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8,
};

interface TiffReader {
  bytes: Uint8Array;
  base: number; // offset of TIFF header
  little: boolean;
}

function tU16(t: TiffReader, off: number): number {
  const i = t.base + off;
  return t.little ? t.bytes[i] | (t.bytes[i + 1] << 8) : (t.bytes[i] << 8) | t.bytes[i + 1];
}
function tU32(t: TiffReader, off: number): number {
  const i = t.base + off;
  return t.little
    ? (t.bytes[i] | (t.bytes[i + 1] << 8) | (t.bytes[i + 2] << 16) | (t.bytes[i + 3] << 24)) >>> 0
    : ((t.bytes[i] << 24) | (t.bytes[i + 1] << 16) | (t.bytes[i + 2] << 8) | t.bytes[i + 3]) >>> 0;
}
function tI32(t: TiffReader, off: number): number {
  const v = tU32(t, off);
  return v > 0x7fffffff ? v - 0x100000000 : v;
}

type TagValue = string | number | number[] | null;

function readTagValue(t: TiffReader, entryOff: number): TagValue {
  const type = tU16(t, entryOff + 2);
  const count = tU32(t, entryOff + 4);
  const size = (TYPE_SIZES[type] ?? 1) * count;
  if (count > 100000) return null;
  const valueOff = size <= 4 ? entryOff + 8 : tU32(t, entryOff + 8);
  if (t.base + valueOff + size > t.bytes.length) return null;
  if (type === 2) return ascii(t.bytes, t.base + valueOff, count);
  const nums: number[] = [];
  for (let i = 0; i < count; i++) {
    if (type === 1 || type === 7) nums.push(t.bytes[t.base + valueOff + i]);
    else if (type === 3) nums.push(tU16(t, valueOff + i * 2));
    else if (type === 4) nums.push(tU32(t, valueOff + i * 4));
    else if (type === 9) nums.push(tI32(t, valueOff + i * 4));
    else if (type === 5 || type === 10) {
      const num = type === 5 ? tU32(t, valueOff + i * 8) : tI32(t, valueOff + i * 8);
      const den = type === 5 ? tU32(t, valueOff + i * 8 + 4) : tI32(t, valueOff + i * 8 + 4);
      nums.push(den === 0 ? 0 : num / den);
    } else return null;
  }
  return nums.length === 1 ? nums[0] : nums;
}

function readIfd(t: TiffReader, ifdOff: number): Map<number, TagValue> {
  const tags = new Map<number, TagValue>();
  if (ifdOff <= 0 || t.base + ifdOff + 2 > t.bytes.length) return tags;
  const count = tU16(t, ifdOff);
  if (count > 512) return tags;
  for (let i = 0; i < count; i++) {
    const entry = ifdOff + 2 + i * 12;
    if (t.base + entry + 12 > t.bytes.length) break;
    tags.set(tU16(t, entry), readTagValue(t, entry));
  }
  return tags;
}

const fmtNum = (v: TagValue): string | null =>
  typeof v === "number" && Number.isFinite(v)
    ? String(Math.round(v * 100) / 100)
    : null;

function parseTiffExif(bytes: Uint8Array, base: number, report: ExifReport): void {
  if (base + 8 > bytes.length) return;
  const order = ascii(bytes, base, 2);
  const little = order === "II";
  if (!little && order !== "MM") return;
  const t: TiffReader = { bytes, base, little };
  if (tU16(t, 2) !== 42) return;
  const ifd0 = readIfd(t, tU32(t, 4));

  const push = (label: string, value: string | null | undefined) => {
    if (value) report.fields.push({ label, value });
  };
  const str = (m: Map<number, TagValue>, tag: number) => {
    const v = m.get(tag);
    return typeof v === "string" && v ? v : null;
  };

  push("Camera make", str(ifd0, 0x010f));
  push("Camera model", str(ifd0, 0x0110));
  push("Software", str(ifd0, 0x0131));
  push("Date / time", str(ifd0, 0x0132));
  push("Artist", str(ifd0, 0x013b));
  push("Copyright", str(ifd0, 0x8298));
  const orient = fmtNum(ifd0.get(0x0112) ?? null);
  if (orient && orient !== "1") push("Orientation", orient);

  const exifPtr = ifd0.get(0x8769);
  if (typeof exifPtr === "number") {
    const ex = readIfd(t, exifPtr);
    push("Date taken", str(ex, 0x9003));
    const exp = ex.get(0x829a);
    if (typeof exp === "number" && exp > 0)
      push("Exposure", exp < 1 ? `1/${Math.round(1 / exp)} s` : `${fmtNum(exp)} s`);
    const fnum = fmtNum(ex.get(0x829d) ?? null);
    if (fnum) push("Aperture", `f/${fnum}`);
    const iso = fmtNum(ex.get(0x8827) ?? null);
    if (iso) push("ISO", iso);
    const focal = fmtNum(ex.get(0x920a) ?? null);
    if (focal) push("Focal length", `${focal} mm`);
    const flash = ex.get(0x9209);
    if (typeof flash === "number") push("Flash", flash & 1 ? "Fired" : "Did not fire");
    const w = ex.get(0xa002), h = ex.get(0xa003);
    if (typeof w === "number") report.width = w;
    if (typeof h === "number") report.height = h;
    push("Lens", str(ex, 0xa434));
  }

  const gpsPtr = ifd0.get(0x8825);
  if (typeof gpsPtr === "number") {
    const gps = readIfd(t, gpsPtr);
    const latRef = str(gps, 1), lat = gps.get(2);
    const lonRef = str(gps, 3), lon = gps.get(4);
    const toDeg = (v: TagValue): number | null =>
      Array.isArray(v) && v.length >= 3 ? v[0] + v[1] / 60 + v[2] / 3600 : null;
    const la = toDeg(lat ?? null), lo = toDeg(lon ?? null);
    if (la !== null && lo !== null) {
      report.gps = {
        lat: latRef === "S" ? -la : la,
        lon: lonRef === "W" ? -lo : lo,
      };
      push(
        "GPS location",
        `${report.gps.lat.toFixed(6)}, ${report.gps.lon.toFixed(6)}`
      );
    }
  }
}

/* ---------------- PNG chunks ---------------- */

interface PngChunk {
  type: string;
  start: number;
  end: number;
  dataStart: number;
  dataLen: number;
}

const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];

function pngChunks(bytes: Uint8Array): PngChunk[] | null {
  if (bytes.length < 8 || PNG_SIG.some((b, i) => bytes[i] !== b)) return null;
  const chunks: PngChunk[] = [];
  let pos = 8;
  while (pos + 12 <= bytes.length) {
    const len =
      ((bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3]) >>> 0;
    const type = ascii(bytes, pos + 4, 4);
    if (pos + 12 + len > bytes.length) break;
    chunks.push({ type, start: pos, end: pos + 12 + len, dataStart: pos + 8, dataLen: len });
    pos += 12 + len;
    if (type === "IEND") break;
  }
  return chunks;
}

const PNG_META_CHUNKS = new Set(["tEXt", "iTXt", "zTXt", "eXIf", "tIME"]);

/* ---------------- public API ---------------- */

export function parseExif(bytes: Uint8Array): ExifReport {
  const report: ExifReport = {
    format: "unknown",
    fields: [],
    gps: null,
    metadataParts: [],
    width: null,
    height: null,
  };

  const segs = jpegSegments(bytes);
  if (segs) {
    report.format = "jpeg";
    for (const seg of segs) {
      const name = jpegPartName(bytes, seg);
      if (name && !report.metadataParts.includes(name)) report.metadataParts.push(name);
      if (seg.marker === 0xe1 && ascii(bytes, seg.dataStart, 4) === "Exif") {
        parseTiffExif(bytes, seg.dataStart + 6, report);
      }
      // SOF0/SOF2 carry dimensions.
      if ((seg.marker === 0xc0 || seg.marker === 0xc2) && seg.dataLen >= 5) {
        report.height = (bytes[seg.dataStart + 1] << 8) | bytes[seg.dataStart + 2];
        report.width = (bytes[seg.dataStart + 3] << 8) | bytes[seg.dataStart + 4];
      }
    }
    return report;
  }

  const chunks = pngChunks(bytes);
  if (chunks) {
    report.format = "png";
    for (const chunk of chunks) {
      if (chunk.type === "IHDR" && chunk.dataLen >= 8) {
        const d = chunk.dataStart;
        report.width = ((bytes[d] << 24) | (bytes[d + 1] << 16) | (bytes[d + 2] << 8) | bytes[d + 3]) >>> 0;
        report.height = ((bytes[d + 4] << 24) | (bytes[d + 5] << 16) | (bytes[d + 6] << 8) | bytes[d + 7]) >>> 0;
      }
      if (PNG_META_CHUNKS.has(chunk.type) && !report.metadataParts.includes(chunk.type)) {
        report.metadataParts.push(chunk.type);
      }
      if (chunk.type === "tEXt") {
        const raw = ascii(bytes, chunk.dataStart, Math.min(chunk.dataLen, 512));
        const nul = raw.indexOf("\0");
        // ascii() stops at NUL; re-read keyword/value separately.
        void nul;
        let kwEnd = chunk.dataStart;
        while (kwEnd < chunk.dataStart + chunk.dataLen && bytes[kwEnd] !== 0) kwEnd++;
        const keyword = ascii(bytes, chunk.dataStart, kwEnd - chunk.dataStart);
        const value = ascii(
          bytes,
          kwEnd + 1,
          Math.min(chunk.dataLen - (kwEnd - chunk.dataStart) - 1, 200)
        );
        if (keyword && value) report.fields.push({ label: keyword, value });
      }
      if (chunk.type === "eXIf") {
        parseTiffExif(bytes, chunk.dataStart, report);
      }
    }
    return report;
  }

  return report;
}

export interface StripResult {
  bytes: Uint8Array;
  removed: string[];
}

/**
 * Remove privacy metadata (EXIF/XMP/comments/text chunks) losslessly.
 * Throws for unsupported formats so the UI can say so plainly.
 */
export function stripMetadata(bytes: Uint8Array): StripResult {
  const segs = jpegSegments(bytes);
  if (segs) {
    const removed: string[] = [];
    const keep: Uint8Array[] = [bytes.slice(0, 2)]; // SOI
    let covered = 2;
    for (const seg of segs) {
      if (seg.start > covered) keep.push(bytes.slice(covered, seg.start));
      const name = jpegPartName(bytes, seg);
      if (isStrippableJpeg(name)) {
        if (name && !removed.includes(name)) removed.push(name);
      } else {
        keep.push(bytes.slice(seg.start, seg.end));
      }
      covered = seg.end;
    }
    if (covered < bytes.length) keep.push(bytes.slice(covered));
    const total = keep.reduce((n, k) => n + k.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const k of keep) {
      out.set(k, off);
      off += k.length;
    }
    return { bytes: out, removed };
  }

  const chunks = pngChunks(bytes);
  if (chunks) {
    const removed: string[] = [];
    const keep: Uint8Array[] = [bytes.slice(0, 8)];
    for (const chunk of chunks) {
      if (PNG_META_CHUNKS.has(chunk.type)) {
        if (!removed.includes(chunk.type)) removed.push(chunk.type);
      } else {
        keep.push(bytes.slice(chunk.start, chunk.end));
      }
    }
    const total = keep.reduce((n, k) => n + k.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const k of keep) {
      out.set(k, off);
      off += k.length;
    }
    return { bytes: out, removed };
  }

  throw new Error("Only JPEG and PNG files can be stripped losslessly.");
}
