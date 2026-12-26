import { describe, expect, it } from "vitest";
import {
  applyHomography,
  bilinearSample,
  invertHomography,
  quadArea,
  quadOutputDims,
  solveHomography,
  solveLinear,
} from "../keystone";

const approx = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

describe("solveLinear", () => {
  it("solves a known 2×2 system", () => {
    const x = solveLinear(
      [
        [2, 1],
        [1, 3],
      ],
      [5, 6]
    );
    expect(approx(x[0], 1.8)).toBe(true);
    expect(approx(x[1], 1.4)).toBe(true);
  });

  it("throws on a singular system", () => {
    expect(() =>
      solveLinear(
        [
          [1, 2],
          [2, 4],
        ],
        [3, 6]
      )
    ).toThrow();
  });
});

describe("solveHomography", () => {
  it("identity quad gives identity transform", () => {
    const q = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 80 },
      { x: 0, y: 80 },
    ];
    const H = solveHomography(q, q);
    for (const p of [
      { x: 0, y: 0 },
      { x: 37, y: 52 },
      { x: 100, y: 80 },
    ]) {
      const m = applyHomography(H, p.x, p.y);
      expect(approx(m.x, p.x, 1e-4)).toBe(true);
      expect(approx(m.y, p.y, 1e-4)).toBe(true);
    }
  });

  it("maps corners exactly for a perspective quad", () => {
    const src = [
      { x: 10, y: 20 },
      { x: 90, y: 15 },
      { x: 95, y: 85 },
      { x: 5, y: 90 },
    ];
    const dst = [
      { x: 0, y: 0 },
      { x: 80, y: 0 },
      { x: 80, y: 70 },
      { x: 0, y: 70 },
    ];
    const H = solveHomography(src, dst);
    for (let i = 0; i < 4; i++) {
      const m = applyHomography(H, src[i].x, src[i].y);
      expect(approx(m.x, dst[i].x, 1e-3)).toBe(true);
      expect(approx(m.y, dst[i].y, 1e-3)).toBe(true);
    }
  });

  it("pure translation is recovered", () => {
    const src = [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 50, y: 50 },
      { x: 0, y: 50 },
    ];
    const dst = src.map((p) => ({ x: p.x + 7, y: p.y - 3 }));
    const H = solveHomography(src, dst);
    const m = applyHomography(H, 10, 20);
    expect(approx(m.x, 17)).toBe(true);
    expect(approx(m.y, 17)).toBe(true);
  });

  it("throws for collinear/degenerate points", () => {
    const line = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 0 },
    ];
    expect(() => solveHomography(line, line)).toThrow();
  });
});

describe("invertHomography", () => {
  it("round-trips points through H and H⁻¹", () => {
    const src = [
      { x: 10, y: 20 },
      { x: 90, y: 15 },
      { x: 95, y: 85 },
      { x: 5, y: 90 },
    ];
    const dst = [
      { x: 0, y: 0 },
      { x: 80, y: 0 },
      { x: 80, y: 70 },
      { x: 0, y: 70 },
    ];
    const H = solveHomography(src, dst);
    const Hi = invertHomography(H);
    for (const p of [
      { x: 30, y: 40 },
      { x: 70, y: 60 },
    ]) {
      const fwd = applyHomography(H, p.x, p.y);
      const back = applyHomography(Hi, fwd.x, fwd.y);
      expect(approx(back.x, p.x, 1e-4)).toBe(true);
      expect(approx(back.y, p.y, 1e-4)).toBe(true);
    }
  });
});

describe("bilinearSample", () => {
  // 2×2 image: R, G / B, W
  const data = new Uint8ClampedArray([
    255, 0, 0, 255, 0, 255, 0, 255,
    0, 0, 255, 255, 255, 255, 255, 255,
  ]);

  it("hits exact pixels at integer coords", () => {
    expect([...bilinearSample(data, 2, 2, 0, 0)]).toEqual([255, 0, 0, 255]);
    expect([...bilinearSample(data, 2, 2, 1, 1)]).toEqual([255, 255, 255, 255]);
  });

  it("averages at the center", () => {
    const [r, g, b] = bilinearSample(data, 2, 2, 0.5, 0.5);
    expect(Math.round(r)).toBe(128);
    expect(Math.round(g)).toBe(128);
    expect(Math.round(b)).toBe(128);
  });

  it("clamps out-of-bounds coords to edges", () => {
    expect([...bilinearSample(data, 2, 2, -5, -5)]).toEqual([255, 0, 0, 255]);
    expect([...bilinearSample(data, 2, 2, 99, 99)]).toEqual([255, 255, 255, 255]);
  });
});

describe("quadOutputDims", () => {
  it("rectangle quad returns its size", () => {
    const d = quadOutputDims([
      { x: 0, y: 0 },
      { x: 200, y: 0 },
      { x: 200, y: 100 },
      { x: 0, y: 100 },
    ]);
    expect(d).toEqual({ w: 200, h: 100 });
  });

  it("trapezoid averages opposite edges", () => {
    // top edge 100, bottom edge 200 → w=150;
    // slanted sides: sqrt(50² + 80²) ≈ 94.34 → h=94
    const d = quadOutputDims([
      { x: 50, y: 0 },
      { x: 150, y: 0 },
      { x: 200, y: 80 },
      { x: 0, y: 80 },
    ]);
    expect(d).toEqual({ w: 150, h: 94 });
  });
});

describe("quadArea", () => {
  it("unit square has area 1", () => {
    expect(
      quadArea([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ])
    ).toBe(0.5 * 2 * 1); // = 1
  });

  it("degenerate line has zero area", () => {
    expect(
      quadArea([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 2, y: 0 },
        { x: 3, y: 0 },
      ])
    ).toBe(0);
  });
});
