import { describe, expect, it } from "vitest";
import { parseSvgSize, svgWithSize } from "../tools/svg";
import { boxBlurRegion, pixelateRegion } from "../tools/blur";
import { fitMemeFontSize, wrapMemeText } from "../tools/meme";
import { clampPan, cornerRadius, coverScale, sourceRect } from "../tools/avatar";

describe("parseSvgSize", () => {
  it("reads width/height attributes", () => {
    expect(parseSvgSize('<svg width="200" height="100"></svg>')).toEqual({
      width: 200, height: 100,
    });
  });
  it("falls back to viewBox and derives missing side", () => {
    expect(parseSvgSize('<svg viewBox="0 0 24 24"></svg>')).toEqual({
      width: 24, height: 24,
    });
    expect(parseSvgSize('<svg width="100" viewBox="0 0 50 25"></svg>')).toEqual({
      width: 100, height: 50,
    });
  });
  it("converts units and rejects non-SVG", () => {
    expect(parseSvgSize('<svg width="1in" height="72pt"></svg>')).toEqual({
      width: 96, height: 96,
    });
    expect(parseSvgSize("<div>no</div>")).toBeNull();
    expect(parseSvgSize('<svg width="100%"></svg>')).toBeNull();
  });
  it("svgWithSize injects size and xmlns", () => {
    const out = svgWithSize('<svg viewBox="0 0 10 10"><rect/></svg>', 40, 40);
    expect(out).toContain('width="40"');
    expect(out).toContain("xmlns=");
    expect(out).toContain('viewBox="0 0 10 10"');
  });
});

function solidImage(w: number, h: number, rgba: [number, number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return data;
}

describe("pixelateRegion / boxBlurRegion", () => {
  it("pixelate averages each block and leaves outside untouched", () => {
    const data = solidImage(4, 4, [0, 0, 0, 255]);
    data.set([255, 255, 255, 255], 0); // one white pixel in top-left 2x2
    pixelateRegion(data, 4, 4, { x: 0, y: 0, w: 2, h: 2 }, 2);
    expect(data[0]).toBe(Math.round(255 / 4));
    expect(data[4]).toBe(Math.round(255 / 4));
    const outside = (3 * 4 + 3) * 4;
    expect(data[outside]).toBe(0);
  });

  it("box blur spreads a bright pixel to neighbours, keeps solid areas solid", () => {
    const data = solidImage(5, 5, [0, 0, 0, 255]);
    data.set([255, 255, 255, 255], (2 * 5 + 2) * 4);
    boxBlurRegion(data, 5, 5, { x: 0, y: 0, w: 5, h: 5 }, 1);
    const center = data[(2 * 5 + 2) * 4];
    const neighbour = data[(2 * 5 + 3) * 4];
    expect(center).toBeGreaterThan(0);
    expect(center).toBeLessThan(255);
    expect(neighbour).toBeGreaterThan(0);

    const solid = solidImage(4, 4, [100, 150, 200, 255]);
    boxBlurRegion(solid, 4, 4, { x: 0, y: 0, w: 4, h: 4 }, 2);
    expect([...solid.slice(0, 4)]).toEqual([100, 150, 200, 255]);
  });

  it("clamps regions that overflow the image", () => {
    const data = solidImage(4, 4, [10, 10, 10, 255]);
    expect(() =>
      pixelateRegion(data, 4, 4, { x: 3, y: 3, w: 100, h: 100 }, 8)
    ).not.toThrow();
  });
});

describe("meme text layout", () => {
  const measure = (text: string, size: number) => text.length * size * 0.6;
  it("wraps words to fit width", () => {
    const lines = wrapMemeText("one two three four", 60, 10, measure);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(measure(l, 10)).toBeLessThanOrEqual(60);
    expect(wrapMemeText("   ", 60, 10, measure)).toEqual([]);
  });
  it("shrinks font until it fits height", () => {
    const { fontSize, lines } = fitMemeFontSize(
      "a very long meme caption that must shrink",
      200, 60, 80, measure
    );
    expect(fontSize).toBeLessThan(80);
    expect(lines.length * fontSize * 1.15).toBeLessThanOrEqual(60 + fontSize);
  });
});

describe("avatar geometry", () => {
  it("coverScale covers the square", () => {
    expect(coverScale(400, 200, 100)).toBe(0.5);
    expect(coverScale(200, 400, 100)).toBe(0.5);
  });
  it("clampPan prevents gaps", () => {
    // 400x200 in 100 view at zoom 1: drawn 200x100, x in [-100,0], y = 0.
    expect(clampPan(50, 50, 400, 200, 100, 1)).toEqual({ x: 0, y: 0 });
    expect(clampPan(-500, -500, 400, 200, 100, 1)).toEqual({ x: -100, y: 0 });
  });
  it("cornerRadius per shape", () => {
    expect(cornerRadius("circle", 512, 20)).toBe(256);
    expect(cornerRadius("square", 512, 20)).toBe(0);
    expect(cornerRadius("rounded", 512, 25)).toBe(128);
  });
  it("sourceRect maps pan back to image coords", () => {
    const r = sourceRect(-50, 0, 400, 200, 100, 1);
    expect(r.sx).toBe(100);
    expect(r.sy).toBe(0);
    expect(r.size).toBe(200);
  });
});
