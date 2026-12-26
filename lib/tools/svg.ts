/** SVG size parsing for the SVG→PNG tool. DOM-free and unit-tested. */

export interface SvgSize {
  width: number;
  height: number;
}

function parseLength(v: string | undefined): number | null {
  if (!v) return null;
  const m = v.trim().match(/^([\d.]+)\s*(px|pt|pc|mm|cm|in|em|rem|%)?$/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  const unit = (m[2] || "px").toLowerCase();
  if (unit === "%") return null;
  const factor: Record<string, number> = {
    px: 1, pt: 96 / 72, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, em: 16, rem: 16,
  };
  return n * (factor[unit] ?? 1);
}

/**
 * Intrinsic size of an SVG document: width/height attributes win,
 * viewBox supplies the aspect (and size when attributes are absent).
 * Returns null when the text is not an SVG or has no usable size.
 */
export function parseSvgSize(svgText: string): SvgSize | null {
  const tag = svgText.match(/<svg\b[^>]*>/i);
  if (!tag) return null;
  const attrs = tag[0];
  const attr = (name: string) => {
    const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i"));
    return m?.[1];
  };
  const w = parseLength(attr("width"));
  const h = parseLength(attr("height"));
  const vb = attr("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const vbW = vb && vb.length === 4 && vb[2] > 0 ? vb[2] : null;
  const vbH = vb && vb.length === 4 && vb[3] > 0 ? vb[3] : null;

  if (w && h) return { width: Math.round(w), height: Math.round(h) };
  if (w && vbW && vbH) return { width: Math.round(w), height: Math.round((w * vbH) / vbW) };
  if (h && vbW && vbH) return { width: Math.round((h * vbW) / vbH), height: Math.round(h) };
  if (vbW && vbH) return { width: Math.round(vbW), height: Math.round(vbH) };
  return null;
}

/** Ensure the SVG root carries explicit width/height so browsers rasterize at the target size. */
export function svgWithSize(svgText: string, width: number, height: number): string {
  return svgText.replace(/<svg\b([^>]*)>/i, (_m, rest: string) => {
    const cleaned = rest
      .replace(/\bwidth\s*=\s*["'][^"']*["']/i, "")
      .replace(/\bheight\s*=\s*["'][^"']*["']/i, "");
    const xmlns = /\bxmlns\s*=/.test(cleaned)
      ? ""
      : ' xmlns="http://www.w3.org/2000/svg"';
    return `<svg${xmlns}${cleaned} width="${Math.round(width)}" height="${Math.round(height)}">`;
  });
}
