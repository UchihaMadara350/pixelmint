import { describe, expect, it } from "vitest";
import { parseExif, stripMetadata } from "../tools/exif";

/** Build a minimal JPEG: SOI, APP0 JFIF, APP1 EXIF (Make + GPS), SOF0, SOS+scan, EOI. */
function makeJpegWithExif(): Uint8Array {
  // TIFF (little-endian): IFD0 { Make="Canon", GPS ptr } ; GPS IFD { latRef N, lat, lonRef E, lon }
  const tiff: number[] = [];
  const push16 = (v: number) => tiff.push(v & 0xff, (v >> 8) & 0xff);
  const push32 = (v: number) =>
    tiff.push(v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >> 24) & 0xff);
  tiff.push(0x49, 0x49); push16(42); push32(8); // header, IFD0 at 8
  // IFD0 at 8: 2 entries -> ends 8+2+24+4 = 38
  push16(2);
  // Make (0x010F), ASCII, count 6, offset 38 ("Canon\0")
  push16(0x010f); push16(2); push32(6); push32(38);
  // GPS ptr (0x8825), LONG, count 1, value 44
  push16(0x8825); push16(4); push32(1); push32(44);
  push32(0); // next IFD
  tiff.push(...[...("Canon\0")].map((c) => c.charCodeAt(0))); // 38..43
  // GPS IFD at 44: 4 entries -> ends 44+2+48+4 = 98
  push16(4);
  // LatRef ASCII "N\0" inline
  push16(1); push16(2); push32(2); tiff.push(0x4e, 0, 0, 0);
  // Lat RATIONAL x3 at 98: 28/1, 36/1, 0/1 -> 28.6
  push16(2); push16(5); push32(3); push32(98);
  // LonRef "E\0"
  push16(3); push16(2); push32(2); tiff.push(0x45, 0, 0, 0);
  // Lon RATIONAL x3 at 122: 77/1, 12/1, 0/1 -> 77.2
  push16(4); push16(5); push32(3); push32(122);
  push32(0);
  for (const [n, d] of [[28, 1], [36, 1], [0, 1], [77, 1], [12, 1], [0, 1]]) {
    push32(n); push32(d);
  }

  const exifPayload = [
    ...[...("Exif\0\0")].map((c) => c.charCodeAt(0)),
    ...tiff,
  ];
  const seg = (marker: number, payload: number[]) => [
    0xff, marker, ((payload.length + 2) >> 8) & 0xff, (payload.length + 2) & 0xff, ...payload,
  ];
  const jfif = [...[...("JFIF\0")].map((c) => c.charCodeAt(0)), 1, 1, 0, 0, 1, 0, 1, 0, 0];
  const sof = [8, 0, 100, 0, 200, 1, 1, 0x11, 0]; // 200x100
  const sos = [1, 1, 0, 0, 63, 0];
  return new Uint8Array([
    0xff, 0xd8,
    ...seg(0xe0, jfif),
    ...seg(0xe1, exifPayload),
    ...seg(0xc0, sof),
    ...seg(0xda, sos),
    0x11, 0x22, 0xff, 0xd9,
  ]);
}

function makePngWithText(): Uint8Array {
  const chunk = (type: string, data: number[]) => {
    const len = data.length;
    return [
      (len >> 24) & 0xff, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff,
      ...[...type].map((c) => c.charCodeAt(0)),
      ...data,
      0, 0, 0, 0, // CRC (parser does not verify)
    ];
  };
  const ihdr = [0, 0, 0, 10, 0, 0, 0, 20, 8, 2, 0, 0, 0];
  const text = [...[...("Author\0Rishi")].map((c) => c.charCodeAt(0))];
  return new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    ...chunk("IHDR", ihdr),
    ...chunk("tEXt", text),
    ...chunk("IDAT", [1, 2, 3]),
    ...chunk("IEND", []),
  ]);
}

describe("parseExif (JPEG)", () => {
  it("reads make, dimensions and GPS", () => {
    const report = parseExif(makeJpegWithExif());
    expect(report.format).toBe("jpeg");
    expect(report.width).toBe(200);
    expect(report.height).toBe(100);
    expect(report.fields).toContainEqual({ label: "Camera make", value: "Canon" });
    expect(report.gps?.lat).toBeCloseTo(28.6, 5);
    expect(report.gps?.lon).toBeCloseTo(77.2, 5);
    expect(report.metadataParts).toContain("EXIF");
  });
});

describe("stripMetadata", () => {
  it("removes EXIF from JPEG but keeps JFIF, SOF and scan data", () => {
    const jpeg = makeJpegWithExif();
    const { bytes, removed } = stripMetadata(jpeg);
    expect(removed).toEqual(["EXIF"]);
    expect(bytes.length).toBeLessThan(jpeg.length);
    const after = parseExif(bytes);
    expect(after.metadataParts).toEqual([]);
    expect(after.gps).toBeNull();
    expect(after.width).toBe(200);
    // Scan bytes + EOI preserved at the tail.
    expect([...bytes.slice(-4)]).toEqual([0x11, 0x22, 0xff, 0xd9]);
  });

  it("removes tEXt from PNG, keeps IHDR/IDAT/IEND", () => {
    const png = makePngWithText();
    const before = parseExif(png);
    expect(before.format).toBe("png");
    expect(before.fields).toContainEqual({ label: "Author", value: "Rishi" });
    expect(before.width).toBe(10);
    const { bytes, removed } = stripMetadata(png);
    expect(removed).toEqual(["tEXt"]);
    expect(parseExif(bytes).fields).toEqual([]);
    expect(bytes.length).toBeLessThan(png.length);
  });

  it("throws for unsupported formats", () => {
    expect(() => stripMetadata(new Uint8Array([1, 2, 3]))).toThrow(/JPEG and PNG/);
    expect(parseExif(new Uint8Array([1, 2, 3])).format).toBe("unknown");
  });
});
