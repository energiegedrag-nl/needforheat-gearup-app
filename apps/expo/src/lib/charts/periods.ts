/**
 * The time window of a chart, chosen with buttons as in Home Assistant (https://www.home-assistant.io,
 * Apache-2.0): its more-info dialog opens on the last 24 hours, its energy dashboard on a calendar day, week,
 * month or year with arrows to step back and forth. All times are epoch milliseconds; calendar boundaries are
 * taken in the home time zone (a week starts on Monday).
 */
import { DateTime } from "luxon";

import { ChartKind } from "./kinds";

export type PeriodUnit = "24h" | "day" | "week" | "month" | "year";

export const PERIOD_UNITS: PeriodUnit[] = ["24h", "day", "week", "month", "year"];

export type Period = { unit: PeriodUnit; start: number; end: number };

const HOUR = 3600_000;

/** The default window for a kind of chart: what a person most likely wants to see first. */
export function defaultPeriodUnit(kind: ChartKind): PeriodUnit {
  // A meter is read per day over a week (HA's energy dashboard); measurements and states over the last 24 h.
  return kind === "bars" ? "week" : "24h";
}

const zoned = (ms: number, zone: string) => DateTime.fromMillis(ms, { zone });

/** The period of a unit that holds `at` (for "24h": the 24 hours ending at `at`, on a whole hour). */
export function periodAt(unit: PeriodUnit, at: number, zone: string): Period {
  if (unit === "24h") {
    const end = zoned(at, zone).startOf("hour").plus({ hours: 1 }).toMillis();
    return { unit, start: end - 24 * HOUR, end };
  }
  const start = zoned(at, zone).startOf(unit);
  return { unit, start: start.toMillis(), end: start.plus({ [`${unit}s`]: 1 }).toMillis() };
}

/** The period `steps` before (negative) or after (positive) the given one. */
export function shiftPeriod(period: Period, steps: number, zone: string): Period {
  if (period.unit === "24h") {
    const delta = steps * 24 * HOUR;
    return { ...period, start: period.start + delta, end: period.end + delta };
  }
  const start = zoned(period.start, zone).plus({ [`${period.unit}s`]: steps });
  return periodAt(period.unit, start.toMillis(), zone);
}

/** Whether the period holds the present moment (the "next" arrow is then disabled). */
export function isCurrent(period: Period, now: number): boolean {
  return period.start <= now && now < period.end;
}

/**
 * A short label for the period in the given locale: "vr 12 dec", "8 – 14 dec", "december 2026", "2026",
 * "11 dec 15:00 – 12 dec 15:00". The app puts "Today", "This week" and the like in front when it is current.
 */
export function periodLabel(period: Period, locale: string, zone: string): string {
  const s = zoned(period.start, zone).setLocale(locale);
  const last = zoned(period.end - 1, zone).setLocale(locale);
  const e = zoned(period.end, zone).setLocale(locale);
  const sameYear = s.year === DateTime.now().setZone(zone).year;
  switch (period.unit) {
    case "24h":
      return `${s.toFormat("d MMM HH:mm")} – ${e.toFormat(e.hasSame(s, "day") ? "HH:mm" : "d MMM HH:mm")}`;
    case "day":
      return s.toFormat(sameYear ? "ccc d MMM" : "ccc d MMM yyyy");
    case "week":
      return s.month === last.month
        ? `${s.toFormat("d")} – ${last.toFormat(sameYear ? "d MMM" : "d MMM yyyy")}`
        : `${s.toFormat("d MMM")} – ${last.toFormat(sameYear ? "d MMM" : "d MMM yyyy")}`;
    case "month":
      return s.toFormat("LLLL yyyy");
    case "year":
      return s.toFormat("yyyy");
  }
}
