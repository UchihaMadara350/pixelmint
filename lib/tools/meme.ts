/** Meme text layout: word wrap + auto-fit. DOM-free and unit-tested. */

export type Measure = (text: string, fontSize: number) => number;

/** Wrap text to lines that fit maxWidth at the given font size. */
export function wrapMemeText(
  text: string,
  maxWidth: number,
  fontSize: number,
  measure: Measure
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(candidate, fontSize) <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Largest font size (≤ startSize, ≥ minSize) whose wrapped lines fit
 * maxWidth and whose total height fits maxHeight.
 */
export function fitMemeFontSize(
  text: string,
  maxWidth: number,
  maxHeight: number,
  startSize: number,
  measure: Measure,
  minSize = 12
): { fontSize: number; lines: string[] } {
  let size = Math.max(minSize, Math.round(startSize));
  while (size > minSize) {
    const lines = wrapMemeText(text, maxWidth, size, measure);
    const widest = Math.max(0, ...lines.map((l) => measure(l, size)));
    if (widest <= maxWidth && lines.length * size * 1.15 <= maxHeight) {
      return { fontSize: size, lines };
    }
    size = Math.floor(size * 0.92);
  }
  return { fontSize: minSize, lines: wrapMemeText(text, maxWidth, minSize, measure) };
}
