/**
 * The layout of a chart as a list of simple shapes (paths, rectangles, lines, text). The app draws them with
 * react-native-svg; a preview script writes them to an SVG file, so the look can be checked on a computer.
 * No React here: pure functions with unit tests.
 */
import { DateTime } from "luxon";

import {
  Bar,
  BucketSize,
  LinePoint,
  Reading,
  bucketEnd,
  bucketStart,
  chooseBucket,
  lastOf,
  coarser,
  fitsQuarters,
  linePoints,
  meterBars,
  splitAtGaps,
  timelineBands,
  typicalInterval,
} from "./buckets";
import { ChartKind } from "./kinds";
import { Domain, niceTicks, timeTicks, valueDomain } from "./ticks";

export type Prim =
  | { t: "path"; d: string; stroke?: string; fill?: string; width?: number; dash?: string; opacity?: number; clip?: boolean }
  | { t: "rect"; x: number; y: number; w: number; h: number; fill: string; opacity?: number; rx?: number; clip?: boolean; stroke?: string }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; stroke: string; width?: number; dash?: string; opacity?: number; clip?: boolean }
  | { t: "circle"; cx: number; cy: number; r: number; fill: string; stroke?: string; width?: number; clip?: boolean }
  | {
      t: "text";
      x: number;
      y: number;
      text: string;
      color: string;
      size: number;
      anchor?: "start" | "middle" | "end";
      weight?: "normal" | "bold";
    };

export type ChartTheme = {
  text: string;
  textMuted: string;
  grid: string;
  surface: string;
  /** Series colours in a fixed order (validated for colour blindness, light and dark separately). */
  series: string[];
  tooltipBackground: string;
  tooltipBorder: string;
};

export type Series = {
  key: string;
  label: string;
  /** Values as displayed (already multiplied by the property's factor), sorted by time. */
  readings: Reading<number>[] | Reading<string>[];
  /** A meter drawn below the zero line (bars), such as the return of electricity. */
  below?: boolean;
  /** Switched off in the legend: not drawn, but it keeps its colour (colour follows the series, not its rank). */
  hidden?: boolean;
  /** The colour of the series, as an index in the theme's series colours (default: its place in the list). */
  color?: number;
  /**
   * The same series one period earlier, moved onto this period: drawn faded (a dashed line, a narrow pale bar
   * beside the current one), as the comparison in Home Assistant's energy dashboard.
   */
  previous?: boolean;
  /** The finest bucket of the readings (the server aggregated them already): a chart never goes finer. */
  resolution?: BucketSize;
};

/** The colour of the series at index i. */
const colorOf = (theme: ChartTheme, series: Series[], i: number) => theme.series[(series[i].color ?? i) % theme.series.length];

/** The coarsest resolution of the series in a chart. */
const resolutionOf = (series: Series[]) => series.reduce<BucketSize | undefined>((r, s) => (s.resolution ? coarser(s.resolution, r) : r), undefined);

export type ChartInput = {
  kind: ChartKind;
  unit: string;
  step?: boolean;
  bounds?: [number?, number?];
  series: Series[];
  /** The visible time window. */
  view: { start: number; end: number };
  /** A zoomed or moved value window (lines and bars); otherwise it follows the data in view. */
  yView?: Domain;
  zone: string;
  locale: string;
  now: number;
  width: number;
  height: number;
  theme: ChartTheme;
  /** The time under the finger: a crosshair with a tooltip. */
  selected?: number;
  /** Numbers in the local style. */
  formatNumber: (value: number, decimals: number) => string;
  /** Texts in the language of the app. */
  words: { pending: string; total: string; net?: string; previous?: string; gap?: string; noData: string; states?: Record<string, string> };
  /** Timelines: the known values of a category in a fixed order, so that a value keeps its colour in every period. */
  stateOrder?: string[];
};

/** A value of a timeline in view, for the legend. */
export type State = { value: string; label: string; color: string };

export type ChartModel = {
  prims: Prim[];
  plot: { x: number; y: number; w: number; h: number };
  bucket: BucketSize;
  /** The value range shown (for zooming the value axis). */
  yDomain: Domain;
  /** Whether there is anything to draw in view. */
  empty: boolean;
  /** Bars per hour that become quarters of an hour when zoomed in. */
  quarters?: boolean;
  /** Timelines: the values in view with their colours. */
  states?: State[];
};

const FONT = 11;
const PAD_TOP = 22;
const PAD_BOTTOM = 22;
const PAD_RIGHT = 10;
const ROW = 30;

/** Text width estimate (proportional font): enough to keep labels apart and inside the box. */
export const textWidth = (text: string, size = FONT) => text.length * size * 0.56;

const isNumeric = (s: Series): s is Series & { readings: Reading<number>[] } =>
  s.readings.length === 0 || typeof s.readings[0].value === "number";

const fmtPath = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

export function layoutChart(input: ChartInput): ChartModel {
  if (input.kind === "timeline") return layoutTimeline(input);
  return input.kind === "bars" ? layoutBars(input) : layoutLine(input);
}

/** What lies in view plus one reading on each side, so lines run on to the edge. */
function inView<T>(readings: Reading<T>[], start: number, end: number): Reading<T>[] {
  let from = readings.findIndex(r => r.time >= start);
  if (from < 0) from = readings.length;
  let to = readings.length;
  for (let i = from; i < readings.length; i++) {
    if (readings[i].time > end) {
      to = i + 1;
      break;
    }
  }
  return readings.slice(Math.max(0, from - 1), to);
}

type Frame = {
  plot: { x: number; y: number; w: number; h: number };
  x: (t: number) => number;
  y: (v: number) => number;
};

function axes(input: ChartInput, domain: Domain, prims: Prim[], leftLabels: string[], ticks: number[], bucket?: BucketSize): Frame {
  const { width, height, view, theme } = input;
  const left = Math.max(28, ...leftLabels.map(l => textWidth(l) + 10));
  const plot = { x: left, y: PAD_TOP, w: Math.max(10, width - left - PAD_RIGHT), h: Math.max(10, height - PAD_TOP - PAD_BOTTOM) };
  const x = (t: number) => plot.x + ((t - view.start) / (view.end - view.start)) * plot.w;
  const y = (v: number) => plot.y + plot.h - ((v - domain.min) / (domain.max - domain.min || 1)) * plot.h;

  // Value axis: recessive grid lines with round values; the unit above them.
  ticks.forEach((v, i) => {
    const yy = y(v);
    if (yy < plot.y - 0.5 || yy > plot.y + plot.h + 0.5) return;
    prims.push({ t: "line", x1: plot.x, y1: yy, x2: plot.x + plot.w, y2: yy, stroke: theme.grid, width: 1, clip: true });
    prims.push({ t: "text", x: plot.x - 6, y: yy + 4, text: leftLabels[i], color: theme.textMuted, size: FONT, anchor: "end" });
  });
  if (input.unit) prims.push({ t: "text", x: plot.x - 6, y: 12, text: input.unit, color: theme.textMuted, size: FONT, anchor: "end", weight: "bold" });

  timeAxis(input, plot, x, prims, bucket);
  return { plot, x, y };
}

function timeAxis(input: ChartInput, plot: Frame["plot"], x: (t: number) => number, prims: Prim[], bucket?: BucketSize) {
  const { view, zone, locale, theme } = input;
  const ticks = timeTicks(view.start, view.end, plot.w, zone, locale);
  let lastRight = -Infinity;
  for (const tick of ticks) {
    const xx = x(tick.time);
    if (tick.major) prims.push({ t: "line", x1: xx, y1: plot.y, x2: xx, y2: plot.y + plot.h, stroke: theme.grid, width: 1, clip: true });
    // Bars of a day or month: the label under the middle of the bar, not at its edge.
    const centre = bucket && bucket !== "raw" ? (x(bucketEnd(tick.time, bucket, zone)) - xx) / 2 : 0;
    if (centre && tick.time >= view.end) continue;
    const w = textWidth(tick.label);
    const left = Math.min(Math.max(xx + centre - w / 2, plot.x - 4), plot.x + plot.w - w + 4);
    if (left < lastRight + 6) continue; // never let labels touch
    lastRight = left + w;
    prims.push({
      t: "text",
      x: left + w / 2,
      y: plot.y + plot.h + 15,
      text: tick.label,
      color: tick.major ? theme.text : theme.textMuted,
      size: FONT,
      anchor: "middle",
      weight: tick.major ? "bold" : "normal",
    });
  }
}

/**
 * The stretch from the last reading to now (or the end of the view): not uploaded yet. Many devices send their
 * readings every few hours, so a gap at the end is expected and marked rather than drawn as missing data.
 */
function pendingZone(input: ChartInput, frame: Frame, last: number | undefined, prims: Prim[], label = true) {
  const { view, now, theme, words } = input;
  const { plot, x } = frame;
  if (now > view.start && now < view.end) {
    const xn = x(now);
    prims.push({ t: "line", x1: xn, y1: plot.y, x2: xn, y2: plot.y + plot.h, stroke: theme.textMuted, width: 1, dash: "2 3" });
  }
  if (last === undefined) return;
  const from = Math.max(last, view.start);
  const to = Math.min(now, view.end);
  if (!(to > from)) return;
  const x0 = x(from);
  const x1 = x(to);
  prims.push({ t: "rect", x: x0, y: plot.y, w: x1 - x0, h: plot.h, fill: theme.textMuted, opacity: 0.08, clip: true });
  // Hatching at 45°, as the texture for "not there yet".
  const hatch: string[] = [];
  for (let k = x0 - plot.h; k < x1; k += 8) {
    const a = Math.max(k, x0);
    const b = Math.min(k + plot.h, x1);
    if (b <= a) continue;
    hatch.push(`M${a.toFixed(1)},${(plot.y + plot.h - (a - k)).toFixed(1)}L${b.toFixed(1)},${(plot.y + plot.h - (b - k)).toFixed(1)}`);
  }
  prims.push({ t: "path", d: hatch.join(""), stroke: theme.textMuted, width: 1, opacity: 0.25, clip: true });
  if (!label) return;
  // The label inside the stretch when it fits, else ending at its right edge (on a backing, over the line).
  const w = textWidth(words.pending, 10);
  const inside = x1 - x0 > w + 8;
  const right = inside ? (x0 + x1) / 2 + w / 2 : Math.max(plot.x + w + 4, Math.min(x1 - 2, plot.x + plot.w));
  if (!inside) prims.push({ t: "rect", x: right - w - 3, y: plot.y + 2, w: w + 6, h: 14, fill: theme.surface, opacity: 0.85, rx: 3 });
  prims.push({ t: "text", x: right - w / 2, y: plot.y + 12, text: words.pending, color: theme.textMuted, size: 10, anchor: "middle" });
}

const lastTime = (series: Series[]) => {
  const times = series.filter(s => !s.hidden).map(s => s.readings[s.readings.length - 1]).map(r => (r ? lastOf(r) : undefined)).filter((t): t is number => t !== undefined);
  return times.length ? Math.max(...times) : undefined;
};

function layoutLine(input: ChartInput): ChartModel {
  const { view, zone, theme } = input;
  const span = view.end - view.start;
  // Hidden series keep their place, so every series keeps its colour.
  const visible = input.series.filter(isNumeric).map(s => ({ s, readings: s.hidden ? [] : inView(s.readings, view.start, view.end) }));
  const count = Math.max(0, ...visible.map(v => v.readings.length));
  const bucket = coarser(chooseBucket("line", span, count), resolutionOf(input.series));
  const lines = visible.map(v => {
    const points = linePoints(v.readings, bucket, zone);
    return { s: v.s, points, parts: splitAtGaps(points, typicalInterval(v.s.readings)) };
  });
  const shown = lines.flatMap(l => l.points.filter(p => p.end >= view.start && p.start <= view.end));
  const domain =
    input.yView ?? valueDomain(shown.flatMap(p => [p.min, p.max]), { bounds: input.bounds as [number?, number?] | undefined });
  const ticks = niceTicks(domain, Math.max(3, Math.round((input.height - PAD_TOP - PAD_BOTTOM) / 45)));
  const yDomain = input.yView ?? { min: ticks.min, max: ticks.max };
  const prims: Prim[] = [];
  const labels = ticks.ticks.map(v => input.formatNumber(v, ticks.decimals));
  const frame = axes(input, yDomain, prims, labels, ticks.ticks);
  const { x, y } = frame;
  pendingZone(input, frame, lastTime(input.series), prims);

  // Previous periods first, so the current lines are drawn over them.
  const order = lines.map((_, i) => i).sort((a, b) => Number(!!lines[b].s.previous) - Number(!!lines[a].s.previous));
  order.forEach(i => {
    const line = lines[i];
    const color = colorOf(theme, input.series, i);
    if (line.s.previous) {
      // The previous period: a thin dashed line under the current one, no band, no dots.
      for (const part of line.parts) {
        const pts = part.map(p => [x(p.time), y(p.mean)] as [number, number]);
        if (pts.length > 1) prims.push({ t: "path", d: fmtPath(pts), stroke: color, width: 1.5, dash: "5 4", opacity: 0.6, clip: true });
      }
      return;
    }
    for (const part of line.parts) {
      if (bucket !== "raw" && part.some(p => p.max > p.min)) {
        // The spread per bucket, as a light band behind the mean.
        const top = part.map(p => [x(p.time), y(p.max)] as [number, number]);
        const bottom = part.map(p => [x(p.time), y(p.min)] as [number, number]).reverse();
        prims.push({ t: "path", d: `${fmtPath([...top, ...bottom])}Z`, fill: color, opacity: 0.16, clip: true });
      }
      const pts: [number, number][] = [];
      part.forEach((p, k) => {
        if (input.step && k > 0) pts.push([x(p.time), y(part[k - 1].mean)]);
        pts.push([x(p.time), y(p.mean)]);
      });
      if (pts.length > 1) prims.push({ t: "path", d: fmtPath(pts), stroke: color, width: 2, clip: true });
      else if (pts.length === 1) prims.push({ t: "circle", cx: pts[0][0], cy: pts[0][1], r: 3, fill: color, clip: true });
    }
    // Few points: show each one (a reading a day is easier to read as dots on a line).
    const inside = line.points.filter(p => p.time >= view.start && p.time <= view.end);
    if (inside.length > 1 && inside.length <= 40) {
      for (const p of inside) prims.push({ t: "circle", cx: x(p.time), cy: y(p.mean), r: 3, fill: color, stroke: theme.surface, width: 1.5, clip: true });
    }
  });

  if (input.selected !== undefined) lineTooltip(input, frame, lines, bucket, ticks.decimals, prims);
  return { prims, plot: frame.plot, bucket, yDomain, empty: shown.length === 0 };
}

function layoutBars(input: ChartInput): ChartModel {
  const { view, zone, theme } = input;
  const span = view.end - view.start;
  // Per quarter of an hour only when every meter shown is read that often.
  const quarters =
    coarser("15m", resolutionOf(input.series)) === "15m" &&
    input.series.every(s => s.hidden || s.readings.length < 2 || fitsQuarters(s.readings as Reading[]));
  const bucket = coarser(chooseBucket("bars", span, 0), quarters ? "15m" : resolutionOf(input.series) ?? "hour");
  // Bars of every member over whole buckets around the view; stacked in member order, up from the zero line,
  // or down from it for a meter that is drawn below (the return of electricity, as in HA's energy dashboard).
  const from = bucketStart(view.start, bucket, zone);
  const to = view.end;
  const members = input.series.filter(isNumeric).map(s => (s.hidden ? [] : meterBars(s.readings, bucket, zone, from, to)));
  const below = input.series.map(s => !!s.below);
  const previous = input.series.map(s => !!s.previous);
  const anyBelow = below.some(Boolean);
  const anyPrevious = previous.some(Boolean);
  const starts = [...new Set(members.flatMap(bars => bars.map(b => b.start)))].sort((a, b) => a - b);
  const valueAt = (i: number, start: number) => members[i].find(b => b.start === start)?.value ?? 0;
  const sumAt = (start: number, down: boolean, prev: boolean) =>
    members.reduce((sum, _bars, i) => sum + (below[i] === down && previous[i] === prev ? valueAt(i, start) : 0), 0);
  const extremes = starts.flatMap(start => [false, true].flatMap(prev => [sumAt(start, false, prev), -sumAt(start, true, prev)]));
  const domain = input.yView ?? valueDomain(extremes, { fromZero: true });
  const ticks = niceTicks(domain, Math.max(3, Math.round((input.height - PAD_TOP - PAD_BOTTOM) / 45)));
  const yDomain = input.yView ?? { min: ticks.min, max: ticks.max };
  const prims: Prim[] = [];
  // Labels centred under day, week and month bars; bars of an hour or a quarter keep labels at their time.
  const centred = bucket === "hour" || bucket === "15m" ? undefined : bucket;
  // Below the zero line the amounts are still positive (returned 2 kWh, not -2 kWh).
  const labels = ticks.ticks.map(v => input.formatNumber(anyBelow ? Math.abs(v) : v, ticks.decimals));
  const frame = axes(input, yDomain, prims, labels, ticks.ticks, centred);
  const { x, y } = frame;
  // Also for a single meter, once the fingers have moved the zero line up from the bottom.
  if (yDomain.min < 0) {
    prims.push({ t: "line", x1: frame.plot.x, y1: y(0), x2: frame.plot.x + frame.plot.w, y2: y(0), stroke: theme.textMuted, width: 1, clip: true });
  }
  pendingZone(input, frame, lastTime(input.series.filter(s => !s.previous)), prims);

  for (const start of starts) {
    const end = bucketEnd(start, bucket, zone);
    const x0 = x(start);
    const w = x(end) - x0;
    const gap = Math.min(2, w * 0.2);
    const inner = Math.max(1, w - gap);
    // With a previous period: a narrow pale bar on the left, the current bar on the right of the bucket.
    const slots = anyPrevious
      ? [
          { prev: true, left: x0 + gap / 2, width: Math.max(1, inner * 0.4 - 1) },
          { prev: false, left: x0 + gap / 2 + inner * 0.4, width: Math.max(1, inner * 0.6) },
        ]
      : [{ prev: false, left: x0 + gap / 2, width: inner }];
    for (const slot of slots) {
      for (const down of anyBelow ? [false, true] : [false]) {
        let base = 0;
        const stack = members.map((_bars, i) => ({ i, value: below[i] === down && previous[i] === slot.prev ? valueAt(i, start) : 0 }));
        stack.forEach(({ i, value }, k) => {
          if (value <= 0) return;
          const isEnd = stack.slice(k + 1).every(other => other.value <= 0);
          const color = colorOf(theme, input.series, i);
          // Next to other parts nothing thinner than a pixel: the meter counts in steps of 0.001 kWh, so the last
          // seconds before a tariff changes can be in the other tariff's bar.
          if (Math.abs(y(value) - y(0)) < 1 && stack.some(other => other.value > value)) return;
          let shape: Prim;
          if (!down) {
            const top = y(base + value);
            const bottom = y(base) - (base > 0 ? 2 : 0); // a 2 px surface gap between stacked parts
            shape = barShape(slot.left, top, slot.width, Math.max(1, bottom - top), color, isEnd);
          } else {
            const top = y(-base) + (base > 0 ? 2 : 0);
            const bottom = y(-(base + value));
            shape = barShape(slot.left, top, slot.width, Math.max(1, bottom - top), color, isEnd, true);
          }
          // Paler too when it is a mean over a stretch without readings.
          const estimated = !!members[i].find(b => b.start === start)?.gap;
          prims.push(slot.prev || estimated ? ({ ...shape, opacity: slot.prev ? 0.35 : 0.5 } as Prim) : shape);
          base += value;
        });
      }
    }
  }

  if (input.selected !== undefined) barTooltip(input, frame, members, bucket, ticks.decimals, prims);
  return { prims, plot: frame.plot, bucket, yDomain, empty: starts.length === 0, quarters: bucket === "hour" && quarters };
}

/**
 * A bar with rounded data end (4 px, smaller for thin bars), square on the baseline. A bar below the zero line
 * (`down`) has its data end at the bottom: it is drawn as the mirror image.
 */
function barShape(x: number, y: number, w: number, h: number, fill: string, roundEnd: boolean, down = false): Prim {
  const r = roundEnd ? Math.min(4, w / 2, h) : 0;
  if (down) {
    const d =
      `M${x.toFixed(1)},${y.toFixed(1)}` +
      `V${(y + h - r).toFixed(1)}` +
      (r ? `Q${x.toFixed(1)},${(y + h).toFixed(1)} ${(x + r).toFixed(1)},${(y + h).toFixed(1)}` : "") +
      `H${(x + w - r).toFixed(1)}` +
      (r ? `Q${(x + w).toFixed(1)},${(y + h).toFixed(1)} ${(x + w).toFixed(1)},${(y + h - r).toFixed(1)}` : "") +
      `V${y.toFixed(1)}Z`;
    return { t: "path", d, fill, clip: true };
  }
  const d =
    `M${x.toFixed(1)},${(y + h).toFixed(1)}` +
    `V${(y + r).toFixed(1)}` +
    (r ? `Q${x.toFixed(1)},${y.toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)}` : "") +
    `H${(x + w - r).toFixed(1)}` +
    (r ? `Q${(x + w).toFixed(1)},${y.toFixed(1)} ${(x + w).toFixed(1)},${(y + r).toFixed(1)}` : "") +
    `V${(y + h).toFixed(1)}Z`;
  return { t: "path", d, fill, clip: true };
}

function layoutTimeline(input: ChartInput): ChartModel {
  const { view, theme, width } = input;
  const prims: Prim[] = [];
  const labelWidth = Math.min(width * 0.35, Math.max(0, ...input.series.map(s => textWidth(s.label))) + 8);
  const many = input.series.length > 1;
  const plot = { x: many ? labelWidth : 6, y: 6, w: width - (many ? labelWidth : 6) - PAD_RIGHT, h: input.series.length * ROW };
  const x = (t: number) => plot.x + ((t - view.start) / (view.end - view.start)) * plot.w;
  const frame: Frame = { plot, x, y: () => 0 };
  timeAxis(input, plot, x, prims);
  pendingZone(input, frame, lastTime(input.series), prims, false);

  const values: string[] = [];
  const bandsPer = input.series.map(s => {
    const readings = (s.readings as Reading<unknown>[]).map(r => ({ time: r.time, value: String(r.value) }));
    const bands = timelineBands(readings, typicalInterval(readings)).filter(b => b.end > view.start && b.start < view.end);
    bands.forEach(b => values.includes(b.value) || values.push(b.value));
    return bands;
  });
  // Colour per value: known values of a category in their fixed order, others in order of first appearance; yes/no
  // get a fixed meaning (yes = first colour, no = grey).
  const order = [...(input.stateOrder ?? []), ...values.filter(v => !input.stateOrder?.includes(v))];
  const colorOf = (v: string) => {
    if (["false", "0", "off"].includes(v.toLowerCase())) return theme.grid;
    const rest = order.filter(w => !["false", "0", "off"].includes(w.toLowerCase()));
    return theme.series[rest.indexOf(v) % theme.series.length];
  };
  const label = (v: string) => input.words.states?.[v.toLowerCase()] ?? v;
  const states = order.filter(v => values.includes(v)).map(v => ({ value: v, label: label(v), color: colorOf(v) }));
  bandsPer.forEach((bands, row) => {
    const top = plot.y + row * ROW + 3;
    if (many) prims.push({ t: "text", x: 0, y: top + ROW / 2 + 1, text: input.series[row].label, color: input.theme.text, size: FONT });
    for (const b of bands) {
      const x0 = Math.max(plot.x, x(b.start));
      const x1 = Math.min(plot.x + plot.w, x(b.end));
      const fill = colorOf(b.value);
      prims.push({ t: "rect", x: x0, y: top, w: Math.max(1, x1 - x0 - 1), h: ROW - 6, fill, rx: 3, clip: true });
      const text = label(b.value);
      if (x1 - x0 > textWidth(text) + 8) {
        const onDark = fill !== theme.grid;
        prims.push({ t: "text", x: (x0 + x1) / 2, y: top + (ROW - 6) / 2 + 4, text, color: onDark ? "#FFFFFF" : theme.text, size: FONT, anchor: "middle" });
      }
    }
  });
  if (input.selected !== undefined) {
    const at = input.selected;
    const lines = bandsPer
      .map((bands, i) => {
        const band = bands.find(b => b.start <= at && at < b.end);
        return band ? { color: colorOf(band.value), text: `${input.series[i].label}: ${label(band.value)}` } : undefined;
      })
      .filter((l): l is { color: string; text: string } => !!l);
    tooltip(input, frame, at, [formatTime(at, "raw", input), ...lines.map(l => l.text)], lines.map(l => l.color), prims);
  }
  return { prims, plot, bucket: "raw", yDomain: { min: 0, max: 1 }, empty: bandsPer.every(b => b.length === 0), states };
}

/** Time of a point or bucket for the tooltip: "vr 12 dec 14:35", "vr 12 dec 14:00–15:00", "december 2026". */
export function formatTime(t: number, bucket: BucketSize, input: Pick<ChartInput, "zone" | "locale">): string {
  const d = DateTime.fromMillis(t, { zone: input.zone }).setLocale(input.locale);
  switch (bucket) {
    case "raw":
      return d.toFormat("ccc d MMM HH:mm");
    case "5m":
    case "15m":
    case "hour": {
      const start = DateTime.fromMillis(bucketStart(t, bucket, input.zone), { zone: input.zone }).setLocale(input.locale);
      const end = DateTime.fromMillis(bucketEnd(start.toMillis(), bucket, input.zone), { zone: input.zone });
      return `${start.toFormat("ccc d MMM HH:mm")}–${end.toFormat("HH:mm")}`;
    }
    case "day":
      return d.toFormat("cccc d MMM");
    case "week": {
      const start = d.startOf("week");
      return `${start.toFormat("d MMM")} – ${start.plus({ days: 6 }).toFormat("d MMM")}`;
    }
    case "month":
      return d.toFormat("LLLL yyyy");
  }
}

function nearest(points: LinePoint[], t: number): LinePoint | undefined {
  let best: LinePoint | undefined;
  for (const p of points) {
    if (p.end > p.start ? p.start <= t && t < p.end : true) {
      if (!best || Math.abs(p.time - t) < Math.abs(best.time - t)) best = p;
    }
  }
  return best;
}

function lineTooltip(
  input: ChartInput,
  frame: Frame,
  lines: { s: Series; points: LinePoint[] }[],
  bucket: BucketSize,
  decimals: number,
  prims: Prim[]
) {
  const at = input.selected!;
  const interval = Math.max(...lines.map(l => typicalInterval(l.s.readings as Reading[]) ?? 0));
  const hits = lines.map((l, i) => {
    const p = nearest(l.points, at);
    // A raw reading far from the finger is not "the value here".
    if (p && bucket === "raw" && Math.abs(p.time - at) > Math.max(2 * interval, (input.view.end - input.view.start) / 40)) return undefined;
    return p ? { p, i, label: l.s.label } : undefined;
  });
  const found = hits.filter((h): h is { p: LinePoint; i: number; label: string } => !!h);
  if (!found.length) return;
  const time = found[0].p.time;
  const fmt = (v: number) => input.formatNumber(v, Math.max(decimals, 1)) + (input.unit ? ` ${input.unit}` : "");
  const texts = found.map(h => {
    const name = lines.length > 1 ? `${h.label}: ` : "";
    const spread = h.p.n > 1 && h.p.max > h.p.min ? ` (${input.formatNumber(h.p.min, Math.max(decimals, 1))}–${input.formatNumber(h.p.max, Math.max(decimals, 1))})` : "";
    return `${name}${fmt(h.p.mean)}${spread}`;
  });
  for (const h of found) {
    prims.push({ t: "circle", cx: frame.x(h.p.time), cy: frame.y(h.p.mean), r: 5, fill: colorOf(input.theme, input.series, h.i), stroke: input.theme.surface, width: 2 });
  }
  tooltip(input, frame, time, [formatTime(time, bucket, input), ...texts], found.map(h => colorOf(input.theme, input.series, h.i)), prims);
}

function barTooltip(input: ChartInput, frame: Frame, members: Bar[][], bucket: BucketSize, decimals: number, prims: Prim[]) {
  const at = input.selected!;
  const start = bucketStart(at, bucket, input.zone);
  const all = members.map((bars, i) => ({ bar: bars.find(b => b.start === start), i })).filter(p => !input.series[p.i].hidden);
  const parts = all.filter(p => !input.series[p.i].previous);
  const earlier = all.filter(p => input.series[p.i].previous);
  if (!all.some(p => p.bar)) return;
  const end = bucketEnd(start, bucket, input.zone);
  const d = Math.max(decimals, 1);
  const fmt = (v: number) => input.formatNumber(v, d) + (input.unit ? ` ${input.unit}` : "");
  const texts: string[] = [];
  const colors: string[] = [];
  if (parts.length > 1) {
    parts.forEach(p => {
      texts.push(`${input.series[p.i].label}: ${fmt(p.bar?.value ?? 0)}`);
      colors.push(colorOf(input.theme, input.series, p.i));
    });
    // With a meter below the zero line the total is the net amount (use minus return).
    const net = parts.reduce((s, p) => s + (input.series[p.i].below ? -1 : 1) * (p.bar?.value ?? 0), 0);
    const anyBelow = parts.some(p => input.series[p.i].below);
    texts.push(`${anyBelow ? input.words.net ?? input.words.total : input.words.total}: ${fmt(net)}`);
    colors.push("");
  } else {
    texts.push(fmt(parts[0]?.bar?.value ?? 0));
    colors.push(parts[0] ? colorOf(input.theme, input.series, parts[0].i) : "");
  }
  if (earlier.length && input.words.previous) {
    // The same bucket one period earlier, net as the current total.
    const net = earlier.reduce((sum, p) => sum + (input.series[p.i].below ? -1 : 1) * (p.bar?.value ?? 0), 0);
    texts.push(`${input.words.previous}: ${fmt(net)}`);
    colors.push("");
  }
  const gap = parts.find(p => p.bar?.gap)?.bar?.gap;
  if (gap && input.words.gap) {
    const at = (t: number) => DateTime.fromMillis(t, { zone: input.zone }).setLocale(input.locale).toFormat("d MMM HH:mm");
    texts.push(input.words.gap, `${at(gap.start)} – ${at(gap.end)}`);
    colors.push("", "");
  }
  const x0 = frame.x(start);
  prims.push({ t: "rect", x: x0, y: frame.plot.y, w: frame.x(end) - x0, h: frame.plot.h, fill: input.theme.text, opacity: 0.06, clip: true });
  tooltip(input, frame, (start + end) / 2, [formatTime(start, bucket, input), ...texts], colors, prims, false);
}

/** A crosshair at `time` and a box with a title line and value lines (a colour dot marks each series). */
function tooltip(input: ChartInput, frame: Frame, time: number, lines: string[], colors: string[], prims: Prim[], crosshair = true) {
  const { theme } = input;
  const { plot } = frame;
  const xx = frame.x(time);
  if (crosshair) prims.push({ t: "line", x1: xx, y1: plot.y, x2: xx, y2: plot.y + plot.h, stroke: theme.text, width: 1, opacity: 0.5 });
  const lineHeight = 16;
  const w = Math.max(...lines.map((l, i) => textWidth(l, i ? 12 : 11) + (i && colors[i - 1] ? 14 : 0))) + 16;
  const h = lines.length * lineHeight + 8;
  let bx = xx + 10;
  if (bx + w > input.width - 2) bx = xx - 10 - w;
  bx = Math.max(2, bx);
  const by = Math.max(2, plot.y - 18);
  prims.push({ t: "rect", x: bx, y: by, w, h, fill: theme.tooltipBackground, stroke: theme.tooltipBorder, rx: 8 });
  lines.forEach((text, i) => {
    const ty = by + 4 + (i + 1) * lineHeight - 4;
    const color = i ? colors[i - 1] : "";
    if (color) prims.push({ t: "circle", cx: bx + 12, cy: ty - 4, r: 4, fill: color });
    prims.push({
      t: "text",
      x: bx + (color ? 22 : 8),
      y: ty,
      text,
      color: i ? theme.text : theme.textMuted,
      size: i ? 12 : 11,
      weight: i && !color ? "bold" : "normal",
    });
  });
}
