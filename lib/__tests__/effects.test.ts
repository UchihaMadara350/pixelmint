import { describe, expect, it } from "vitest";
import { tiltShiftMask, vignetteFactor } from "../effects";

describe("vignetteFactor", () => {
  it("is 1 at the center regardless of strength", () => {
    expect(vignetteFactor(0.5, 0.5, 1, 0.5)).toBe(1);
    expect(vignetteFactor(0.5, 0.5, 0.8, 0)).toBe(1);
  });

  it("is 1 everywhere when strength is 0", () => {
    expect(vignetteFactor(0, 0, 0, 0.5)).toBe(1);
    expect(vignetteFactor(1, 1, 0, 0.9)).toBe(1);
  });

  it("darkens corners to 1-strength at full strength", () => {
    const f = vignetteFactor(0, 0, 1, 0.5);
    expect(f).toBeCloseTo(0, 5);
    const half = vignetteFactor(0, 0, 0.5, 0.5);
    expect(half).toBeCloseTo(0.5, 5);
  });

  it("feather 0 keeps the inner region untouched", () => {
    // with feather 0, darkening starts at d=1 (corners only)
    expect(vignetteFactor(0.5, 0.6, 1, 0)).toBe(1);
    expect(vignetteFactor(0, 0, 1, 0)).toBeLessThan(0.01);
  });

  it("is symmetric", () => {
    expect(vignetteFactor(0.2, 0.3, 0.7, 0.4)).toBe(
      vignetteFactor(0.8, 0.7, 0.7, 0.4)
    );
  });
});

describe("tiltShiftMask", () => {
  it("is 1 at the band center", () => {
    expect(tiltShiftMask(50, 100, 50, 40)).toBe(1);
  });

  it("is 0 far outside the band", () => {
    expect(tiltShiftMask(0, 100, 50, 20)).toBe(0);
    expect(tiltShiftMask(100, 100, 50, 20)).toBe(0);
  });

  it("feathers smoothly between sharp and blurred", () => {
    const h = 100;
    const near = tiltShiftMask(55, h, 50, 40);
    const far = tiltShiftMask(80, h, 50, 40);
    expect(near).toBeGreaterThan(far);
    expect(near).toBeLessThanOrEqual(1);
    expect(far).toBeGreaterThanOrEqual(0);
  });

  it("wider band keeps more rows sharp", () => {
    const narrow = tiltShiftMask(70, 100, 50, 10);
    const wide = tiltShiftMask(70, 100, 50, 60);
    expect(wide).toBeGreaterThan(narrow);
  });
});
