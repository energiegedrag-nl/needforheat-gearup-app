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
 * the start of the bucket). `gapEnd`: an interpolated value within a gap, which lasted until then.
 * `opens`: the first value of a bucket of the server, of which the last one follows.
 */
export type Reading<T = number> = { time: number; value: T; min?: number; max?: number; n?: number; last?: number; gapEnd?: number; opens?: boolean };

export const BUCKET_SIZES: BucketSize[] = ["raw", "5m", "15m", "hour", "day", "week", "month"];

/** The coarser of two bucket sizes: a chart never shows finer buckets than the data it has. */
export const coarser = (a: BucketSize, b?: BucketSize): BucketSize =>
  b && BUCKET_SIZES.indexOf(b) > BUCKET_SIZES.indexOf(a) ? b : a;

/** A point of a line: the mean of a bucket with its spread, or one reading (min = max = mean, n = 1). */
export type LinePoint = { start: number; end: number; time: number; mean: number; min: number; max: number; n: number };

/** A bar: the change of a meter over [start, end). `gap`: mostly a mean over this stretch without readings. */
export type Bar = { start: number; end: number; value: number; gap?: { start: number; end: number } };

/** A band of a timeline: one value from start to end. */
export type Band = { start: number; end: number; value: string };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Most points a line draws before it is aggregated; about one per two pixels on a phone. */
export const MAX_RAW_POINTS = 600;

/** Up to this span a meter is drawn per quarter of an hour (48 bars): some tariffs change per quarter. */
export const MAX_QUARTER_SPAN = 12 * HOUR;

/** The bucket for a visible span: finer when zoomed in, never more points than a phone can show. */
export function chooseBucket(kind: ChartKind, span: number, readingsInSpan: number): BucketSize {
  if (kind === "timeline") return "raw";
  if (kind === "bars") {
    if (span <= MAX_QUARTER_SPAN) return "15m";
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

/**
 * The usual time between readings (the median), or undefined with fewer than two readings. The short step to the first
 * value of a next bucket of the server does not count: it says nothing about how far apart the buckets are.
 */
export function typicalInterval(readings: Reading<unknown>[]): number | undefined {
  if (readings.length < 2) return undefined;
  const gaps = readings
    .slice(1)
    .map((r, i) => (r.opens ? 0 : r.time - readings[i].time))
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

/** Whether readings are missing between two readings of a meter: much longer than usual, or a whole bucket without one. */
function isGap(from: number, to: number, usual: number | undefined, size: BucketSize, zone: string): boolean {
  if (usual !== undefined && to - from > 3 * usual) return true;
  return size !== "raw" && bucketEnd(bucketStart(from, size, zone), size, zone) < bucketStart(to, size, zone);
}

/** Whether a meter is read often enough for bars per quarter of an hour (a DSMR 4 gas meter: once an hour). */
export function fitsQuarters(readings: Reading<unknown>[]): boolean {
  const usual = typicalInterval(readings);
  return usual !== undefined && usual <= 16 * MINUTE;
}

/** A reading this close to the start of a bucket counts as the reading at that moment. */
const AT_BOUNDARY = MINUTE;

/**
 * Readings of a meter completed with its value at the start of each bucket, so the use between the last reading of one
 * bucket and the first of the next is not all counted in the next. A module that reads at 22:55:02 and 23:00:07 put
 * five minutes of the evening in the bar of 23:00, in the colour of the tariff that had just ended. A reading within a
 * minute of the boundary is the value there (the tariff changes on the hour); else the use is divided by time. The
 * value is put just before the boundary, in the bucket that ends. Gaps are left to `meterBars`.
 */
function withBoundaries(readings: Reading[], usual: number | undefined, size: BucketSize, zone: string): Reading[] {
  if (size === "raw" || !readings.length) return readings;
  const out: Reading[] = [readings[0]];
  let end = bucketEnd(bucketStart(readings[0].time, size, zone), size, zone);
  for (let i = 1; i < readings.length; i++) {
    const a = readings[i - 1];
    const b = readings[i];
    if (b.time >= end) {
      if (b.value >= a.value && a.time < end - 1 && !isGap(a.time, b.time, usual, size, zone)) {
        let value = a.value + ((b.value - a.value) * (end - a.time)) / (b.time - a.time);
        if (b.time - end <= AT_BOUNDARY) value = b.value;
        else if (end - a.time <= AT_BOUNDARY) value = a.value;
        out.push({ time: end - 1, value });
      }
      end = bucketEnd(bucketStart(b.time, size, zone), size, zone);
    }
    out.push(b);
  }
  return out;
}

/**
 * Bars of a meter: per bucket its value at the end minus that at the start (Home Assistant's "change"; see
 * `withBoundaries`). The first bucket without an earlier reading counts from its own first reading. A meter that goes
 * back (replaced or reset) counts as no use. Readings must be sorted by time; bars are made from `from` to `to`.
 *
 * Where readings are missing the meter still tells how much was used, not when: that use is spread evenly over the
 * gap, and only its share within [from, to) counts. Put in the first bar after the gap it looked like a peak. A bar
 * that is for more than half such a mean says so (`gap`). After the last reading there are no bars.
 */
export function meterBars(received: Reading[], size: BucketSize, zone: string, from: number, to: number): Bar[] {
  const usual = typicalInterval(received);
  const readings = withBoundaries(received, usual, size, zone);
  const buckets: { start: number; end: number; value?: number; gapMs: number; gap?: Bar["gap"] }[] = [];
  for (let start = bucketStart(from, size, zone); start < to; ) {
    const end = bucketEnd(start, size, zone);
    buckets.push({ start, end, gapMs: 0 });
    start = end;
  }

  /** The use between two readings with a gap between them, over the buckets it covers. */
  const spread = (a: Reading, b: Reading) => {
    if (b.value < a.value) return;
    const gap = { start: a.time, end: b.gapEnd ?? b.time };
    for (const bucket of buckets) {
      const covered = Math.min(bucket.end, b.time) - Math.max(bucket.start, a.time, from);
      if (covered <= 0) continue;
      bucket.value = (bucket.value ?? 0) + ((b.value - a.value) * covered) / (b.time - a.time);
      bucket.gapMs += covered;
      bucket.gap = gap;
    }
  };

  let i = 0;
  let previous: Reading | undefined;
  while (i < readings.length && readings[i].time < from) previous = readings[i++];
  for (const bucket of buckets) {
    if (i >= readings.length || readings[i].time >= bucket.end) continue;
    const first = readings[i];
    let last = first;
    while (i < readings.length && readings[i].time < bucket.end) {
      const next = readings[i++];
      // A gap within the bar does not change its use, only how sure it is.
      if (next.value >= last.value && isGap(last.time, next.time, usual, size, zone)) {
        bucket.gapMs += next.time - last.time;
        bucket.gap = { start: last.time, end: next.gapEnd ?? next.time };
      }
      last = next;
    }
    let base = previous ?? first;
    if (previous && isGap(previous.time, first.time, usual, size, zone)) {
      spread(previous, first);
      if (first.value >= previous.value) base = first;
    }
    bucket.value = (bucket.value ?? 0) + Math.max(0, last.value - base.value);
    previous = last;
  }
  // A view that ends within a gap: the reading after it is known, the bars up to the end of the view too.
  if (previous && i < readings.length && isGap(previous.time, readings[i].time, usual, size, zone)) spread(previous, readings[i]);

  return buckets
    .filter(b => b.value !== undefined)
    .map(b => ({
      start: b.start,
      end: b.end,
      value: round(b.value as number),
      ...(b.gapMs > (b.end - b.start) / 2 && { gap: b.gap }),
    }));
}

/**
 * The readings of a meter over a period, completed with the nearest readings outside it (`before`, `after`; undefined
 * when there are none) when the period starts or ends in a gap. At the end the value is interpolated, so the use after
 * the period does not count in it.
 */
export function completeMeter(readings: Reading[], before: Reading | undefined, after: Reading | undefined, end: number): Reading[] {
  const all = before && (!readings.length || before.time < readings[0].time) ? [before, ...readings] : readings;
  const last = all[all.length - 1];
  const at = end - 1;
  if (!after || !last || last.time >= at || after.time <= at || after.value < last.value) return all;
  const value = last.value + ((after.value - last.value) * (at - last.time)) / (after.time - last.time);
  return [...all, { time: at, value, gapEnd: after.time }];
}

/** Whether a meter's period ends in a gap, so the reading after it is needed (see completeMeter). */
export function endsInGap(readings: Reading[], end: number): boolean {
  const last = readings[readings.length - 1];
  if (!last) return true;
  return end - last.time > Math.max(HOUR, 3 * (typicalInterval(readings) ?? 0));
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
