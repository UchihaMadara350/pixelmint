/**
 * Favicon helpers: ICO container builder (PNG-embedded, the modern
 * format every current browser accepts), sizes, manifest + HTML snippet.
 * DOM-free and unit-tested.
 */

export const FAVICON_PNG_SIZES = [16, 32, 48, 64, 96, 128, 180, 192, 256, 512];
export const ICO_SIZES = [16, 32, 48];

export interface IcoEntry {
  size: number;
  png: Uint8Array;
}

/** Build a .ico file embedding PNG images (sizes ≤ 256). */
export function buildIco(entries: IcoEntry[]): Uint8Array {
  const valid = entries.filter((e) => e.size >= 1 && e.size <= 256 && e.png.length > 0);
  if (valid.length === 0) throw new Error("No icon images supplied.");
  const headerSize = 6 + valid.length * 16;
  const total = headerSize + valid.reduce((n, e) => n + e.png.length, 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, valid.length, true);
  let offset = headerSize;
  valid.forEach((e, i) => {
    const p = 6 + i * 16;
    out[p] = e.size === 256 ? 0 : e.size; // width byte (0 = 256)
    out[p + 1] = e.size === 256 ? 0 : e.size; // height byte
    out[p + 2] = 0; // palette colors
    out[p + 3] = 0; // reserved
    view.setUint16(p + 4, 1, true); // color planes
    view.setUint16(p + 6, 32, true); // bits per pixel
    view.setUint32(p + 8, e.png.length, true);
    view.setUint32(p + 12, offset, true);
    out.set(e.png, offset);
    offset += e.png.length;
  });
  return out;
}

export function faviconHtmlSnippet(): string {
  return [
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
  ].join("\n");
}

export function webManifest(name: string, themeColor = "#7c3aed"): string {
  const clean = name.trim() || "My Site";
  return (
    JSON.stringify(
      {
        name: clean,
        short_name: clean.slice(0, 12),
        icons: [
          { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
        ],
        theme_color: themeColor,
        background_color: "#ffffff",
        display: "standalone",
      },
      null,
      2
    ) + "\n"
  );
}

/** Standard download filename for a generated icon size. */
export function faviconFileName(size: number): string {
  if (size === 180) return "apple-touch-icon.png";
  if (size === 192) return "android-chrome-192x192.png";
  if (size === 512) return "android-chrome-512x512.png";
  return `favicon-${size}x${size}.png`;
}
