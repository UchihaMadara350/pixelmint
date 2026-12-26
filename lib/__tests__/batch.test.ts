import { describe, expect, it } from "vitest";
import { calcResizeDimensions, DEFAULT_BATCH_OPTIONS } from "../batch";

describe("calcResizeDimensions", () => {
  const base = (o: Partial<typeof DEFAULT_BATCH_OPTIONS> = {}) => ({
    ...DEFAULT_BATCH_OPTIONS,
    ...o,
  });

  it("percent mode scales both axes", () => {
    expect(calcResizeDimensions(2000, 1000, base({ mode: "percent", percent: 50 }))).toEqual({
      w: 1000,
      h: 500,
    });
    expect(calcResizeDimensions(333, 333, base({ mode: "percent", percent: 33 }))).toEqual({
      w: 110,
      h: 110,
    });
  });

  it("maxdim caps the longest side and preserves aspect", () => {
    // 4000×3000 → cap 2000 → 2000×1500
    expect(calcResizeDimensions(4000, 3000, base({ mode: "maxdim", maxDim: 2000 }))).toEqual({
      w: 2000,
      h: 1500,
    });
    // smaller than cap → unchanged
    expect(calcResizeDimensions(800, 600, base({ mode: "maxdim", maxDim: 2000 }))).toEqual({
      w: 800,
      h: 600,
    });
    // portrait: height is the longest side
    expect(calcResizeDimensions(600, 1200, base({ mode: "maxdim", maxDim: 600 }))).toEqual({
      w: 300,
      h: 600,
    });
  });

  it("exact mode with locked aspect fits inside the box", () => {
    // 4000×3000 into 1000×1000 → 1000×750
    expect(
      calcResizeDimensions(4000, 3000, base({ mode: "exact", exactW: 1000, exactH: 1000 }))
    ).toEqual({ w: 1000, h: 750 });
  });

  it("exact mode unlocked uses the exact size", () => {
    expect(
      calcResizeDimensions(4000, 3000, base({ mode: "exact", exactW: 1000, exactH: 1000, lockAspect: false }))
    ).toEqual({ w: 1000, h: 1000 });
  });

  it("never returns dimensions below 1 or above 8000", () => {
    expect(calcResizeDimensions(10, 10, base({ mode: "percent", percent: 1 }))).toEqual({
      w: 1,
      h: 1,
    });
    const big = calcResizeDimensions(8000, 8000, base({ mode: "percent", percent: 400 }));
    expect(big.w).toBeLessThanOrEqual(8000);
    expect(big.h).toBeLessThanOrEqual(8000);
  });
});
