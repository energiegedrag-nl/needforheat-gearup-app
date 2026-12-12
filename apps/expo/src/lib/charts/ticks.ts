/**
 * Axes a person can read: round numbers on the value axis (steps of 1, 2, 2.5 or 5 times a power of ten) and
 * whole hours, days, weeks or months on the time axis, in the home time zone.
 */
import { DateTime } from "luxon";

export type Domain = { min: number; max: number };

export type NumericTicks = { min: number; max: number; step: number; ticks: number[]; decimals: number };

const STEPS = [1, 2, 2.5, 5, 10];

/** A round step so that about `count` steps span `range`. */
export function niceStep(range: number, count: number): number {
  const raw = range / Math.max(1, count);
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = STEPS.find(s => s * power >= raw * 0.999) ?? 10;
  return step * power;
}

/** Ticks covering [min, max], widened to whole steps; at most about `count` of them. */
export function niceTicks(domain: Domain, count = 5): NumericTicks {
  let { min, max } = domain;
  if (!(max > min)) {
    // One value (or none): a band around it, so a flat line sits in the middle.
    const pad = Math.abs(min) > 0 ? Math.abs(min) * 0.05 : 1;
    min -= pad;
    max += pad;
  }
  const step = niceStep(max - min, count);
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step * 1e-6; v += step) ticks.push(Math.round(v / step) * step);
  return { min: lo, max: hi, step, ticks: ticks.map(t => Number(t.toPrecision(12))), decimals: decimals(step) };
}

/** Decimals needed to write multiples of a step (0.25 -> 2, 0.5 -> 1, 20 -> 0). */
export function decimals(step: number): number {
  for (let d = 0; d < 10; d++) {
    if (Math.abs(Math.round(step * 10 ** d) - step * 10 ** d) < 1e-6) return d;
  }
  return 10;
}

/**
 * The value range a chart shows: the data with a little room, never past natural bounds (0 % and 100 %), from
 * 0 for bars (a bar's length is its value), and not from 0 for a line (temperature 19–22 °C would be flat).
 */
export function valueDomain(values: number[], options: { fromZero?: boolean; bounds?: [number?, number?] } = {}): Domain {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) return { min: 0, max: 1 };
  let min = Math.min(...finite);
  let max = Math.max(...finite);
  if (options.fromZero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  } else {
    const pad = (max - min) * 0.05;
    min -= pad;
    max += pad;
  }
  const [lower, upper] = options.bounds ?? [];
  if (lower !== undefined) min = Math.max(lower, min);
  if (upper !== undefined) max = Math.min(upper, max);
  return { min, max };
}

export type TimeTick = { time: number; label: string; major: boolean };

type TimeStep = { unit: "minute" | "hour" | "day" | "week" | "month" | "year"; n: number; ms: number };

const MIN = 60_000;
const H = 60 * MIN;
const D = 24 * H;
const TIME_STEPS: TimeStep[] = [
  { unit: "minute", n: 5, ms: 5 * MIN },
  { unit: "minute", n: 15, ms: 15 * MIN },
  { unit: "minute", n: 30, ms: 30 * MIN },
  { unit: "hour", n: 1, ms: H },
  { unit: "hour", n: 2, ms: 2 * H },
  { unit: "hour", n: 3, ms: 3 * H },
  { unit: "hour", n: 6, ms: 6 * H },
  { unit: "hour", n: 12, ms: 12 * H },
  { unit: "day", n: 1, ms: D },
  { unit: "day", n: 2, ms: 2 * D },
  { unit: "week", n: 1, ms: 7 * D },
  { unit: "month", n: 1, ms: 30 * D },
  { unit: "month", n: 3, ms: 91 * D },
  { unit: "year", n: 1, ms: 365 * D },
];

/** The first tick at or after `t` for a step: on a multiple of n hours, days or months in the zone. */
function firstTick(t: number, step: TimeStep, zone: string): DateTime {
  const local = DateTime.fromMillis(t, { zone });
  let d: DateTime;
  switch (step.unit) {
    case "minute":
      d = local.startOf("hour").plus({ minutes: Math.floor(local.minute / step.n) * step.n });
      break;
    case "hour":
      d = local.startOf("day").plus({ hours: Math.floor(local.hour / step.n) * step.n });
      break;
    case "day":
      d = local.startOf("day");
      if (step.n > 1) d = d.minus({ days: (d.day - 1) % step.n });
      break;
    case "week":
      d = local.startOf("week");
      break;
    case "month":
      d = local.startOf("month").minus({ months: (local.month - 1) % step.n });
      break;
    case "year":
      d = local.startOf("year");
      break;
  }
  while (d.toMillis() < t) d = d.plus({ [`${step.unit}s`]: step.n });
  return d;
}

/**
 * Ticks for the time axis between start and end, about one per `minSpacing` pixels at most. Labels are short
 * ("15:00", "di 9", "9 dec", "dec", "2026"); a tick on a new day (or month, year) is major and says so.
 */
export function timeTicks(start: number, end: number, width: number, zone: string, locale: string, minSpacing = 56): TimeTick[] {
  const span = end - start;
  if (!(span > 0) || width <= 0) return [];
  const maxTicks = Math.max(2, Math.floor(width / minSpacing));
  const step = TIME_STEPS.find(s => span / s.ms <= maxTicks) ?? TIME_STEPS[TIME_STEPS.length - 1];
  const ticks: TimeTick[] = [];
  let previous: DateTime | undefined;
  for (let d = firstTick(start, step, zone).setLocale(locale); d.toMillis() <= end; d = d.plus({ [`${step.unit}s`]: step.n })) {
    ticks.push({ time: d.toMillis(), ...labelFor(d, step, previous) });
    previous = d;
  }
  return ticks;
}

function labelFor(d: DateTime, step: TimeStep, previous: DateTime | undefined): { label: string; major: boolean } {
  switch (step.unit) {
    case "minute":
    case "hour": {
      const newDay = d.hour === 0 && d.minute === 0;
      return newDay ? { label: d.toFormat("ccc d"), major: true } : { label: d.toFormat("HH:mm"), major: false };
    }
    case "day":
    case "week": {
      const newMonth = !previous || previous.month !== d.month;
      return { label: d.toFormat(newMonth ? "d MMM" : step.unit === "day" && step.n === 1 ? "ccc d" : "d"), major: newMonth };
    }
    case "month": {
      const newYear = d.month === 1;
      return { label: d.toFormat(newYear ? "MMM yyyy" : "MMM"), major: newYear };
    }
    case "year":
      return { label: d.toFormat("yyyy"), major: true };
  }
}
