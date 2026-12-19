/**
 * Readings into what a chart draws: points of a line (raw, or a mean with min and max per bucket as in Home
 * Assistant's statistics), bars of the change of a meter per bucket (as in HA's energy dashboard), and bands
 * of a timeline. The bucket follows the visible span, so zooming in shows more detail. Times in epoch ms;
 * buckets of an hour or longer start on whole hours, days, weeks (Monday) and months in the home time zone.
 */
import { DateTime } from "luxon";

import { ChartKind } from "./kinds";

export type BucketSize = "raw" | "5m" | "15m" | "hour" | "day" | "week" | "month";

/**
 * A reading: one measurement, or a bucket the server aggregated already (its mean as `value`, with the lowest
 * and highest value, the number of measurements and the time of its last measurement as `last`; its `time` is
 * the start of the bucket).
 */
export type Reading<T = number> = { time: number; value: T; min?: number; max?: number; n?: number; last?: number };

export const BUCKET_SIZES: BucketSize[] = ["raw", "5m", "15m", "hour", "day", "week", "month"];

/** The coarser of two bucket sizes: a chart never shows finer buckets than the data it has. */
export const coarser = (a: BucketSize, b?: BucketSize): BucketSize =>
  b && BUCKET_SIZES.indexOf(b) > BUCKET_SIZES.indexOf(a) ? b : a;

/** A point of a line: the mean of a bucket with its spread, or one reading (min = max = mean, n = 1). */
export type LinePoint = { start: number; end: number; time: number; mean: number; min: number; max: number; n: number };

/** A bar: the change of a meter over [start, end). */
export type Bar = { start: number; end: number; value: number };

/** A band of a timeline: one value from start to end. */
export type Band = { start: number; end: number; value: string };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Most points a line draws before it is aggregated; about one per two pixels on a phone. */
export const MAX_RAW_POINTS = 600;

/** The bucket for a visible span: finer when zoomed in, never more points than a phone can show. */
export function chooseBucket(kind: ChartKind, span: number, readingsInSpan: number): BucketSize {
  if (kind === "timeline") return "raw";
  if (kind === "bars") {
    if (span <= 3 * DAY) return "hour";
    if (span <= 93 * DAY) return "day";
    if (span <= 200 * DAY) return "week";
    return "month";
  }
  if (span <= 3 * DAY) {
    if (readingsInSpan <= MAX_RAW_POINTS) return "raw";
    return span <= DAY ? "5m" : "15m";
  }
  if (span <= 16 * DAY) return "hour";
  if (span <= 200 * DAY) return "day";
  return "week";
}

/** The start of the bucket that holds `t`. */
export function bucketStart(t: number, size: BucketSize, zone: string): number {
  switch (size) {
    case "raw":
      return t;
    case "5m":
      return t - (t % (5 * MINUTE));
    case "15m": {
      // Quarters of the whole hour in the zone (some zones are a quarter or half hour off UTC).
      const local = DateTime.fromMillis(t, { zone });
      return local.startOf("hour").toMillis() + Math.floor(local.minute / 15) * 15 * MINUTE;
    }
    default:
      return DateTime.fromMillis(t, { zone }).startOf(size).toMillis();
  }
}

/** The end of the bucket that starts at `start` (the start of the next one). */
export function bucketEnd(start: number, size: BucketSize, zone: string): number {
  switch (size) {
    case "raw":
      return start;
    case "5m":
      return start + 5 * MINUTE;
    case "15m":
      return start + 15 * MINUTE;
    default:
      return DateTime.fromMillis(start, { zone }).plus({ [`${size}s`]: 1 }).toMillis();
  }
}

/** The usual time between readings (the median), or undefined with fewer than two readings. */
export function typicalInterval(readings: Reading<unknown>[]): number | undefined {
  if (readings.length < 2) return undefined;
  const gaps = readings
    .slice(1)
    .map((r, i) => r.time - readings[i].time)
    .filter(g => g > 0)
    .sort((a, b) => a - b);
  return gaps.length ? gaps[Math.floor(gaps.length / 2)] : undefined;
}

/** The time of the last measurement in a reading (an aggregated reading starts at its bucket). */
export const lastOf = (r: Reading<unknown>) => r.last ?? r.time;

/**
 * Points of a line for the given bucket size; readings must be sorted by time. The mean of a bucket is drawn
 * in its middle, but never after its last measurement nor before its first: the bucket still filling (this
 * hour, today) would otherwise put a point in the stretch where no data has come in yet.
 */
export function linePoints(readings: Reading[], size: BucketSize, zone: string): LinePoint[] {
  if (size === "raw") {
    return readings.map(r => ({ start: r.time, end: r.time, time: r.time, mean: r.value, min: r.min ?? r.value, max: r.max ?? r.value, n: r.n ?? 1 }));
  }
  const points: LinePoint[] = [];
  let current: (LinePoint & { sum: number; first: number; last: number }) | undefined;
  for (const r of readings) {
    if (!current || r.time >= current.end) {
      if (current) points.push(finish(current));
      const start = bucketStart(r.time, size, zone);
      const end = bucketEnd(start, size, zone);
      current = { start, end, time: 0, mean: 0, min: r.min ?? r.value, max: r.max ?? r.value, n: 0, sum: 0, first: r.time, last: lastOf(r) };
    }
    // An aggregated reading counts with its number of measurements.
    const n = r.n ?? 1;
    current.sum += r.value * n;
    current.n += n;
    current.min = Math.min(current.min, r.min ?? r.value);
    current.max = Math.max(current.max, r.max ?? r.value);
    current.last = Math.max(current.last, lastOf(r));
  }
  if (current) points.push(finish(current));
  return points;
}

function finish(p: LinePoint & { sum: number; first: number; last: number }): LinePoint {
  const { sum, first, last, ...point } = p;
  const middle = (p.start + p.end) / 2;
  return { ...point, time: Math.min(Math.max(middle, first), last), mean: sum / p.n };
}

/**
 * Lines broken where data is missing: a gap longer than three times the usual interval (and longer than a
 * bucket) is not bridged, as Home Assistant breaks a line where a sensor was unavailable.
 */
export function splitAtGaps(points: LinePoint[], interval: number | undefined): LinePoint[][] {
  const lines: LinePoint[][] = [];
  let line: LinePoint[] = [];
  for (const p of points) {
    const prev = line[line.length - 1];
    if (prev) {
      const bucketed = p.end > p.start;
      const gap = bucketed ? p.start - prev.end : p.time - prev.time;
      const allowed = bucketed ? 0 : 3 * (interval ?? Infinity);
      if (gap > allowed) {
        lines.push(line);
        line = [];
      }
    }
    line.push(p);
  }
  if (line.length) lines.push(line);
  return lines;
}

const round = (x: number) => Math.round(x * 1e6) / 1e6;

/**
 * Bars of a meter: per bucket the last reading minus the last reading before the bucket (Home Assistant's
 * "change"). The first bucket without an earlier reading counts from its own first reading. A meter that goes
 * back (replaced or reset) counts as no use. Buckets without readings get no bar; their use shows in the next
 * bucket with a reading. Readings must be sorted by time; bars are made from `from` to `to`.
 */
export function meterBars(readings: Reading[], size: BucketSize, zone: string, from: number, to: number): Bar[] {
  const bars: Bar[] = [];
  let i = 0;
  let previous: number | undefined;
  while (i < readings.length && readings[i].time < from) previous = readings[i++].value;

  for (let start = bucketStart(from, size, zone); start < to; ) {
    const end = bucketEnd(start, size, zone);
    let last: number | undefined;
    let first: number | undefined;
    while (i < readings.length && readings[i].time < end) {
      first ??= readings[i].value;
      last = readings[i++].value;
    }
    if (last !== undefined) {
      const base = previous ?? first!;
      bars.push({ start, end, value: Math.max(0, round(last - base)) });
      previous = last;
    }
    start = end;
  }
  return bars;
}

/**
 * Bands of a timeline: each value lasts until the next reading, or one usual interval when data stops for a
 * while. The last value ends at the last reading: after it nothing has come in yet.
 */
export function timelineBands(readings: Reading<string>[], interval: number | undefined): Band[] {
  const bands: Band[] = [];
  const hold = interval ?? HOUR;
  readings.forEach((r, i) => {
    const next = readings[i + 1];
    const end = !next ? r.time : next.time - r.time <= 3 * hold ? next.time : r.time + hold;
    const prev = bands[bands.length - 1];
    if (prev && prev.value === r.value && prev.end === r.time) prev.end = end;
    else bands.push({ start: r.time, end, value: r.value });
  });
  return bands;
}

/** The use of a meter over [from, to): the sum of its daily bars, as the total above a chart. */
export function meterTotal(readings: Reading[], zone: string, from: number, to: number): number | undefined {
  const bars = meterBars(readings, "day", zone, from, to);
  return bars.length ? round(bars.reduce((sum, b) => sum + b.value, 0)) : undefined;
}
