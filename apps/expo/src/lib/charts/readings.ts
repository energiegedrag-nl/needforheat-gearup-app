/**
 * From what the server returns to readings for a chart. For a long period the app asks the server for a mean per
 * hour or day (as Home Assistant keeps hourly long-term statistics), so a year is a few thousand buckets instead
 * of 50 000 measurements; a server that can not aggregate yet returns the measurements, which still work.
 */
import { BucketSize, Reading } from "./buckets";
import { ChartKind } from "./kinds";

const DAY = 24 * 3600_000;

/** The aggregate to ask the server for a period of `span` ms: none up to 3 days, hours up to 93 days, then days. */
export function serverAggregate(kind: ChartKind, span: number): "hour" | "day" | undefined {
  if (kind === "timeline" || span <= 3 * DAY) return undefined;
  return span <= 93 * DAY ? "hour" : "day";
}

type RawMeasurement = { time: number; value: string };
type ServerBucket = { time: number; n: number; mean?: number | null; min?: number | null; max?: number | null; last: string; last_time: number };

export type ChartData = { aggregated: false; measurements: RawMeasurement[] } | { aggregated: true; buckets: ServerBucket[] };

const toNumber = (value: string) => Number(String(value).trim().replace(",", "."));

/** The usual time (s) between the measurements in the buckets: their first is not sent, but its time follows from this. */
function usualStep(buckets: ServerBucket[]): number | undefined {
  const steps = buckets
    .filter(b => b.n > 1)
    .map(b => (b.last_time - b.time) / (b.n - 1))
    .sort((a, b) => a - b);
  return steps[Math.floor(steps.length / 2)];
}

/**
 * Readings for a chart of the given kind, values multiplied by `factor` (fractions as percentages). A line gets
 * the mean of each bucket with its spread; a timeline the last value of each bucket at its time, and a
 * meter its first and last: with only the last (22:55, 23:55) the use between 22:55 and 23:00 fell in the hour of 23:00,
 * in the colour of the tariff that had just ended. A meter only goes up, so its lowest value is its first.
 */
export function toReadings(
  data: ChartData | undefined,
  kind: ChartKind,
  factor: number,
  aggregate?: BucketSize
): { readings: Reading<number>[] | Reading<string>[]; resolution?: BucketSize } {
  if (!data) return { readings: [] };
  if (!data.aggregated) {
    const readings =
      kind === "timeline"
        ? data.measurements.map(d => ({ time: d.time * 1000, value: String(d.value) }))
        : data.measurements.map(d => ({ time: d.time * 1000, value: toNumber(d.value) * factor })).filter(r => Number.isFinite(r.value));
    return { readings: (readings as Reading<number | string>[]).sort((a, b) => a.time - b.time) as Reading<number>[] };
  }
  const buckets = [...data.buckets].sort((a, b) => a.time - b.time);
  if (kind === "line") {
    const readings = buckets
      .filter(b => typeof b.mean === "number")
      .map(b => ({
        time: b.time * 1000,
        value: (b.mean as number) * factor,
        min: (b.min ?? (b.mean as number)) * factor,
        max: (b.max ?? (b.mean as number)) * factor,
        n: b.n,
        last: b.last_time * 1000,
      }));
    return { readings, resolution: aggregate };
  }
  if (kind === "timeline") {
    return { readings: buckets.map(b => ({ time: b.last_time * 1000, value: b.last })) };
  }
  const usual = usualStep(buckets);
  const readings = buckets
    .flatMap(b => {
      const last = { time: b.last_time * 1000, value: toNumber(b.last) * factor };
      if (b.n < 2 || typeof b.min !== "number" || usual === undefined) return [last];
      const first = Math.max(b.time, b.last_time - (b.n - 1) * usual);
      return first < b.last_time ? [{ time: first * 1000, value: b.min * factor, opens: true }, last] : [last];
    })
    .filter(r => Number.isFinite(r.value))
    .sort((a, b) => a.time - b.time);
  return { readings, resolution: aggregate };
}
