/**
 * Zooming and moving a chart with two fingers, as in a map app: what lies between the fingers stays between them.
 * Plain arithmetic, called on the UI thread for every move of the fingers.
 */

/** A window of the chart: time (start, end) and values (bottom, top). */
export type Win = { s: number; e: number; y0: number; y1: number };

/** The positions of the two fingers, in px in the chart. */
export type Fingers = { ax: number; ay: number; bx: number; by: number };

export type TwoFingerLimits = {
  plot: { x: number; y: number; w: number; h: number };
  /** The time window cannot leave the chosen period, nor become shorter than minSpan. */
  period: { start: number; end: number };
  minSpan: number;
  /** The values the data reach: the value window stays around them. */
  reach: { min: number; max: number };
  /**
   * What the value axis allows: `free` (lines), `zero` (bars: the zero line keeps its place, as a bar's length is
   * its value) or `fixed` (timelines have no value axis).
   */
  values: "free" | "zero" | "fixed";
};

/**
 * Fingers closer together than this in one direction do not zoom in that direction: two fingers side by side are
 * never exactly level, and a ratio of a few px would make the chart jump.
 */
const MIN_SPREAD = 48;
/** So far the fingers can drift up or down before the values move: a pinch in time keeps the automatic value axis. */
const VALUE_SLOP = 14;
/** The value window is at most this many times larger, or smaller, than what the data reach. */
const MAX_OUT = 3;
const MAX_IN = 50;

function spreadRatio(from: number, to: number): number {
  "worklet";
  return Math.max(MIN_SPREAD, Math.abs(to)) / Math.max(MIN_SPREAD, Math.abs(from));
}

function clamp(value: number, low: number, high: number): number {
  "worklet";
  return Math.min(high, Math.max(low, value));
}

/** The window after the fingers moved from `from` to `to`, starting with window `win`. */
export function twoFingerWindow(win: Win, from: Fingers, to: Fingers, limits: TwoFingerLimits): Win {
  "worklet";
  const { plot, period, minSpan, reach, values } = limits;

  // Time: the moment between the fingers stays between them, as far as the period allows.
  const span = period.end - period.start;
  const length = win.e - win.s;
  const nextLength = Math.min(span, Math.max(minSpan, length / spreadRatio(from.bx - from.ax, to.bx - to.ax)));
  const moment = win.s + (((from.ax + from.bx) / 2 - plot.x) / plot.w) * length;
  const start = moment - (((to.ax + to.bx) / 2 - plot.x) / plot.w) * nextLength;
  const s = clamp(start, period.start, period.end - nextLength);
  const next = { s, e: s + nextLength, y0: win.y0, y1: win.y1 };
  if (values === "fixed") return next;

  const range = win.y1 - win.y0;
  const full = reach.max - reach.min || range;
  const ratio = spreadRatio(from.by - from.ay, to.by - to.ay);
  const nextRange = clamp(range / ratio, full / MAX_IN, full * MAX_OUT);
  if (values === "zero") {
    const k = nextRange / range;
    return { ...next, y0: win.y0 * k, y1: win.y1 * k };
  }

  const fromY = (from.ay + from.by) / 2;
  const drift = (to.ay + to.by) / 2 - fromY;
  const shift = Math.sign(drift) * Math.max(0, Math.abs(drift) - VALUE_SLOP);
  if (shift === 0 && ratio === 1) return next;
  const value = win.y1 - ((fromY - plot.y) / plot.h) * range;
  const top = value + ((fromY + shift - plot.y) / plot.h) * nextRange;
  // The middle of the chart stays among the data, so the line can always be found again.
  const middle = clamp(top - nextRange / 2, reach.min, reach.max);
  return { ...next, y0: middle - nextRange / 2, y1: middle + nextRange / 2 };
}
