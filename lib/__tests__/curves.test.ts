import { describe, expect, it } from "vitest";
import {
  applyLUTsToPixels,
  buildCurveLUT,
  combineCurveLUTs,
  identityCurve,
  normalizeCurvePoints,
} from "../curves";

describe("normalizeCurvePoints", () => {
  it("sorts by x and clamps to 0–255", () => {
    const pts = normalizeCurvePoints([
      { x: 200, y: 100 },
      { x: -10, y: 999 },
      { x: 50, y: 60 },
    ]);
    expect(pts[0]).toEqual({ x: 0, y: 255 }); // clamped -10→0, y 999→255
    expect(pts[1]).toEqual({ x: 50, y: 60 });
    expect(pts[2]).toEqual({ x: 200, y: 100 });
    expect(pts[3]).toEqual({ x: 255, y: 100 }); // flat-extended from nearest
  });

  it("dedupes duplicate x, later point wins", () => {
    const pts = normalizeCurvePoints([
      { x: 100, y: 10 },
      { x: 100, y: 90 },
    ]);
    expect(pts.find((p) => p.x === 100)).toEqual({ x: 100, y: 90 });
  });

  it("guarantees 0 and 255 endpoints", () => {
    const pts = normalizeCurvePoints([{ x: 128, y: 200 }]);
    expect(pts[0].x).toBe(0);
    expect(pts[pts.length - 1].x).toBe(255);
  });
});

describe("buildCurveLUT", () => {
  it("identity curve maps every value to itself", () => {
    const lut = buildCurveLUT(identityCurve());
    for (let v = 0; v < 256; v++) expect(lut[v]).toBe(v);
  });

  it("single midpoint anchor interpolates linearly", () => {
    // (0,0) → (128,64) → (255,255)
    const lut = buildCurveLUT([
      { x: 0, y: 0 },
      { x: 128, y: 64 },
      { x: 255, y: 255 },
    ]);
    expect(lut[0]).toBe(0);
    expect(lut[128]).toBe(64);
    expect(lut[64]).toBe(32); // halfway between (0,0) and (128,64)
    expect(lut[255]).toBe(255);
    // second segment: (128,64)→(255,255): at 192 → 64 + 0.5*(191) ≈ 160
    expect(lut[192]).toBe(160);
  });

  it("inverted curve flips values", () => {
    const lut = buildCurveLUT([
      { x: 0, y: 255 },
      { x: 255, y: 0 },
    ]);
    expect(lut[0]).toBe(255);
    expect(lut[255]).toBe(0);
    expect(lut[128]).toBe(127); // 255 - 128, rounded from 127.5 → 128? check
  });

  it("clamps out-of-range control points", () => {
    const lut = buildCurveLUT([
      { x: 0, y: -50 },
      { x: 255, y: 999 },
    ]);
    expect(lut[0]).toBe(0);
    expect(lut[255]).toBe(255);
  });
});

describe("combineCurveLUTs", () => {
  it("folds master through each channel: chan[master[v]]", () => {
    const master = buildCurveLUT([
      { x: 0, y: 0 },
      { x: 255, y: 128 },
    ]); // master[255] = 128
    const r = buildCurveLUT(identityCurve());
    const g = buildCurveLUT([
      { x: 0, y: 255 },
      { x: 255, y: 0 },
    ]); // g[v] = 255 - v
    const b = buildCurveLUT(identityCurve());
    const { r: cr, g: cg, b: cb } = combineCurveLUTs(master, r, g, b);
    expect(cr[255]).toBe(128); // r[master[255]] = r[128] = 128
    expect(cg[255]).toBe(127); // g[128] = 255-128 = 127
    expect(cb[0]).toBe(0);
  });

  it("identity everywhere stays identity", () => {
    const id = buildCurveLUT(identityCurve());
    const { r, g, b } = combineCurveLUTs(id, id, id, id);
    for (let v = 0; v < 256; v++) {
      expect(r[v]).toBe(v);
      expect(g[v]).toBe(v);
      expect(b[v]).toBe(v);
    }
  });
});

describe("applyLUTsToPixels", () => {
  it("maps RGB channels and leaves alpha untouched", () => {
    const id = buildCurveLUT(identityCurve());
    const inv = buildCurveLUT([
      { x: 0, y: 255 },
      { x: 255, y: 0 },
    ]);
    const luts = combineCurveLUTs(id, inv, id, id);
    const data = new Uint8ClampedArray([10, 20, 30, 200, 250, 5, 100, 0]);
    applyLUTsToPixels(data, luts);
    expect([...data]).toEqual([245, 20, 30, 200, 5, 5, 100, 0]);
  });
});
