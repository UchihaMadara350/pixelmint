import { describe, expect, it } from "vitest";
import {
  buildIco,
  faviconFileName,
  faviconHtmlSnippet,
  webManifest,
} from "../tools/favicon";
import { buildPdf, fitRect } from "../tools/pdf";

describe("buildIco", () => {
  it("writes a valid ICO header and directory", () => {
    const png16 = new Uint8Array([137, 80, 78, 71, 1]);
    const png32 = new Uint8Array([137, 80, 78, 71, 2, 2]);
    const ico = buildIco([
      { size: 16, png: png16 },
      { size: 32, png: png32 },
    ]);
    const view = new DataView(ico.buffer);
    expect(view.getUint16(0, true)).toBe(0);
    expect(view.getUint16(2, true)).toBe(1);
    expect(view.getUint16(4, true)).toBe(2);
    expect(ico[6]).toBe(16);
    expect(view.getUint32(6 + 8, true)).toBe(png16.length);
    expect(view.getUint32(6 + 12, true)).toBe(6 + 32);
    expect(ico[6 + 16]).toBe(32);
    expect(view.getUint32(6 + 16 + 12, true)).toBe(6 + 32 + png16.length);
    expect(ico.length).toBe(6 + 32 + png16.length + png32.length);
  });

  it("encodes 256 as 0 and rejects empty input", () => {
    const ico = buildIco([{ size: 256, png: new Uint8Array([1]) }]);
    expect(ico[6]).toBe(0);
    expect(() => buildIco([])).toThrow();
  });

  it("snippet, manifest and filenames use standard names", () => {
    expect(faviconHtmlSnippet()).toContain('rel="apple-touch-icon"');
    const manifest = JSON.parse(webManifest("My App"));
    expect(manifest.icons[1].sizes).toBe("512x512");
    expect(faviconFileName(180)).toBe("apple-touch-icon.png");
    expect(faviconFileName(32)).toBe("favicon-32x32.png");
  });
});

describe("buildPdf", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);

  it("fitRect centers and preserves aspect", () => {
    const r = fitRect(200, 100, 100, 100);
    expect(r.w).toBe(100);
    expect(r.h).toBe(50);
    expect(r.x).toBe(0);
    expect(r.y).toBe(25);
  });

  it("produces a structurally valid PDF with correct xref offsets", () => {
    const pdf = buildPdf(
      [
        { jpeg, width: 800, height: 600 },
        { jpeg, width: 600, height: 800 },
      ],
      { pageSize: "a4", marginPt: 36 }
    );
    const text = new TextDecoder("latin1").decode(pdf);
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("/Count 2");
    expect(text).toContain("/DCTDecode");
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    // Landscape first image -> landscape A4; portrait second -> portrait.
    expect(text).toContain("/MediaBox [0 0 841.89 595.28]");
    expect(text).toContain("/MediaBox [0 0 595.28 841.89]");
    // Every xref offset must point at its "N 0 obj".
    const xref = text.slice(text.indexOf("xref\n"));
    const lines = xref.split("\n").slice(2);
    let checked = 0;
    lines.forEach((line, i) => {
      const m = line.match(/^(\d{10}) 00000 n/);
      if (!m) return;
      const off = parseInt(m[1], 10);
      expect(text.slice(off, off + 12)).toContain(`${i} 0 obj`);
      checked++;
    });
    expect(checked).toBe(8); // catalog, pages, 2x(page+content+image)
  });

  it("fit mode makes the page the image size", () => {
    const pdf = buildPdf([{ jpeg, width: 400, height: 300 }], {
      pageSize: "fit",
      marginPt: 0,
    });
    expect(new TextDecoder("latin1").decode(pdf)).toContain(
      "/MediaBox [0 0 400 300]"
    );
  });

  it("rejects zero images", () => {
    expect(() => buildPdf([], { pageSize: "a4", marginPt: 0 })).toThrow();
  });
});
