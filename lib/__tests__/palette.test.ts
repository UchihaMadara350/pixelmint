import { describe, expect, it } from "vitest";
import {
  extractPalette,
  paletteToCss,
  paletteToJson,
  rgbToHex,
  rgbToHsl,
} from "../tools/palette";

function pixels(colors: [number, number, number, number][]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(colors.length * 4);
  colors.forEach((c, i) => data.set(c, i * 4));
  return data;
}

describe("extractPalette", () => {
  it("returns the single color of a solid image", () => {
    const data = pixels(Array(100).fill([255, 0, 0, 255]));
    const pal = extractPalette(data, 6);
    expect(pal).toHaveLength(1);
    expect(pal[0].hex).toBe("#FF0000");
    expect(pal[0].share).toBeCloseTo(1);
  });

  it("splits two dominant colors, biggest first", () => {
    const data = pixels([
      ...Array(75).fill([0, 0, 0, 255]),
      ...Array(25).fill([255, 255, 255, 255]),
    ]);
    const pal = extractPalette(data, 2);
    expect(pal.map((c) => c.hex)).toEqual(["#000000", "#FFFFFF"]);
    expect(pal[0].share).toBeGreaterThan(pal[1].share);
    expect(pal[0].share + pal[1].share).toBeCloseTo(1);
  });

  it("ignores transparent pixels and handles empty input", () => {
    expect(extractPalette(pixels([[10, 20, 30, 0]]), 4)).toEqual([]);
    expect(extractPalette(new Uint8ClampedArray(0), 4)).toEqual([]);
  });

  it("never returns more colors than requested", () => {
    const many = Array.from({ length: 500 }, (_, i) => [
      i % 256, (i * 7) % 256, (i * 13) % 256, 255,
    ] as [number, number, number, number]);
    expect(extractPalette(pixels(many), 5).length).toBeLessThanOrEqual(5);
  });
});

describe("color formatting", () => {
  it("rgbToHex pads and clamps", () => {
    expect(rgbToHex(1, 2, 3)).toBe("#010203");
    expect(rgbToHex(300, -5, 128)).toBe("#FF0080");
  });
  it("rgbToHsl handles primaries and gray", () => {
    expect(rgbToHsl(255, 0, 0)).toEqual({ h: 0, s: 100, l: 50 });
    expect(rgbToHsl(128, 128, 128).s).toBe(0);
  });
  it("exports CSS variables and JSON", () => {
    const pal = extractPalette(pixels(Array(10).fill([124, 58, 237, 255])), 1);
    expect(paletteToCss(pal)).toContain("--color-1: #7C3AED;");
    const json = JSON.parse(paletteToJson(pal));
    expect(json[0].hex).toBe("#7C3AED");
    expect(json[0].rgb).toBe("rgb(124, 58, 237)");
  });
});
