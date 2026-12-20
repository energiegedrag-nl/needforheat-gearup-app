import { describe, expect, it } from "@jest/globals";

import { Fingers, TwoFingerLimits, twoFingerWindow, Win } from "./twoFingers";

const H = 3600_000;
const limits: TwoFingerLimits = {
  plot: { x: 40, y: 20, w: 300, h: 200 },
  period: { start: 0, end: 24 * H },
  minSpan: H / 2,
  reach: { min: 10, max: 30 },
  values: "free",
};
const full: Win = { s: 0, e: 24 * H, y0: 10, y1: 30 };
const zoomed: Win = { s: 6 * H, e: 18 * H, y0: 15, y1: 25 };
/** Fingers around a middle, dx and dy apart. */
const at = (x: number, y: number, dx: number, dy: number): Fingers => ({
  ax: x - dx / 2,
  ay: y - dy / 2,
  bx: x + dx / 2,
  by: y + dy / 2,
});
const timeAt = (w: Win, x: number) => w.s + ((x - 40) / 300) * (w.e - w.s);
const valueAt = (w: Win, y: number) => w.y1 - ((y - 20) / 200) * (w.y1 - w.y0);

describe("twoFingerWindow", () => {
  it("changes nothing while the fingers stay where they are", () => {
    const f = at(190, 120, 100, 100);
    expect(twoFingerWindow(zoomed, f, f, limits)).toEqual(zoomed);
  });

  it("zooms time and values at once, around the point between the fingers", () => {
    const w = twoFingerWindow(full, at(140, 80, 100, 60), at(140, 80, 200, 90), limits);
    expect(w.e - w.s).toBeCloseTo(12 * H);
    expect(w.y1 - w.y0).toBeCloseTo(20 / 1.5);
    expect(timeAt(w, 140)).toBeCloseTo(timeAt(full, 140));
    expect(valueAt(w, 80)).toBeCloseTo(valueAt(full, 80));
  });

  it("keeps the value axis with the fingers side by side, also when they are not quite level", () => {
    const w = twoFingerWindow(full, at(190, 120, 80, 6), at(190, 130, 160, 40), limits);
    expect(w.e - w.s).toBeCloseTo(12 * H);
    expect([w.y0, w.y1]).toEqual([10, 30]);
  });

  it("zooms only the values with the fingers one above the other", () => {
    const w = twoFingerWindow(full, at(190, 120, 10, 60), at(190, 120, 30, 120), limits);
    expect([w.s, w.e]).toEqual([0, 24 * H]);
    expect([w.y0, w.y1]).toEqual([15, 25]);
  });

  it("moves in both directions at once", () => {
    const w = twoFingerWindow(zoomed, at(190, 120, 100, 60), at(215, 154, 100, 60), limits);
    expect(w.s).toBeCloseTo(5 * H); // 25 px to the right: an hour earlier
    expect(w.y1).toBeCloseTo(26); // 34 px down, less the 14 px that do not count: higher values come into view
    expect(w.y1 - w.y0).toBeCloseTo(10);
  });

  it("stays inside the period and above the shortest span", () => {
    const moved = twoFingerWindow(zoomed, at(60, 120, 100, 0), at(330, 120, 100, 0), limits);
    expect([moved.s, moved.e]).toEqual([0, 12 * H]);
    const out = twoFingerWindow(zoomed, at(190, 120, 280, 0), at(190, 120, 50, 0), limits);
    expect([out.s, out.e]).toEqual([0, 24 * H]);
    const tiny = twoFingerWindow({ ...zoomed, e: 7 * H }, at(190, 120, 50, 0), at(190, 120, 290, 0), limits);
    expect(tiny.e - tiny.s).toBeCloseTo(H / 2);
  });

  it("cannot lose the data out of view or zoom values without end", () => {
    const moved = twoFingerWindow(zoomed, at(190, 20, 60, 60), at(190, 1000, 60, 60), limits);
    expect((moved.y0 + moved.y1) / 2).toBe(30);
    const out = twoFingerWindow({ ...full, y0: 0, y1: 50 }, at(190, 120, 0, 200), at(190, 120, 0, 10), limits);
    expect(out.y1 - out.y0).toBeCloseTo(60);
    const inside = twoFingerWindow({ ...full, y0: 20, y1: 20.5 }, at(190, 120, 0, 50), at(190, 120, 0, 200), limits);
    expect(inside.y1 - inside.y0).toBeCloseTo(0.4);
  });

  it("keeps the zero line of bars in its place", () => {
    const bars = { ...limits, reach: { min: -5, max: 10 }, values: "zero" as const };
    const w = twoFingerWindow({ ...full, y0: -5, y1: 10 }, at(190, 120, 0, 60), at(190, 170, 0, 120), bars);
    expect([w.y0, w.y1]).toEqual([-2.5, 5]);
    expect(Math.abs(twoFingerWindow({ ...full, y0: 0, y1: 10 }, at(190, 99, 0, 60), at(190, 9, 0, 90), bars).y0)).toBe(0);
  });

  it("leaves the rows of a timeline alone", () => {
    const rows = { ...limits, values: "fixed" as const };
    const w = twoFingerWindow({ ...full, y0: 0, y1: 1 }, at(190, 120, 60, 60), at(190, 170, 120, 120), rows);
    expect([w.y0, w.y1]).toEqual([0, 1]);
    expect(w.e - w.s).toBeCloseTo(12 * H);
  });
});
