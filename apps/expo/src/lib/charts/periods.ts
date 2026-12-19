/**
 * The time window of a chart, chosen with buttons as in Home Assistant (https://www.home-assistant.io,
 * Apache-2.0): its more-info dialog opens on the last 24 hours, its energy dashboard on a calendar day, week,
 * month or year with arrows to step back and forth, and its date pickers also offer rolling windows that end
 * now ("now-24h", "now-7d", "now-30d", "now-12m"). Here every length comes both ways: rolling (up to now) and
 * calendar (today, this week, this month, this year). Rolling days and months are whole ones, as HA's
 * "now-12m" (from the start of the month 11 months ago up to the end of this month), so that bars per day or
 * month are never cut in half. All times are epoch milliseconds; calendar boundaries are taken in the home
 * time zone (a week starts on Monday).
 */
import { DateTime } from "luxon";

import { ChartKind } from "./kinds";

/** A rolling window up to now. */
export type RollingUnit = "24h" | "7d" | "30d" | "12m";
/** A calendar period. */
export type CalendarUnit = "day" | "week" | "month" | "year";
export type PeriodUnit = RollingUnit | CalendarUnit;

export const ROLLING_UNITS: RollingUnit[] = ["24h", "7d", "30d", "12m"];
export const CALENDAR_UNITS: CalendarUnit[] = ["day", "week", "month", "year"];
export const PERIOD_UNITS: PeriodUnit[] = [...ROLLING_UNITS, ...CALENDAR_UNITS];

/** Whether a unit is a rolling window up to now. */
export const isRolling = (unit: PeriodUnit): unit is RollingUnit => (ROLLING_UNITS as string[]).includes(unit);

/** The same length the other way: last 7 days ↔ this week, and so on. */
export function counterpart(unit: PeriodUnit): PeriodUnit {
  const i = PERIOD_UNITS.indexOf(unit) % 4;
  return isRolling(unit) ? CALENDAR_UNITS[i] : ROLLING_UNITS[i];
}

/** The length of a unit, as an index 0–3 (day, week, month, year). */
export const lengthOf = (unit: PeriodUnit) => PERIOD_UNITS.indexOf(unit) % 4;

export type Period = { unit: PeriodUnit; start: number; end: number };

/** The default window for a kind of chart: what a person most likely wants to see first. */
export function defaultPeriodUnit(kind: ChartKind): PeriodUnit {
  // A meter is read per day over the last 7 days (whole days, so 7 full bars); measurements and states over the
  // last 24 h, as in HA's more-info dialog.
  return kind === "bars" ? "7d" : "24h";
}

const zoned = (ms: number, zone: string) => DateTime.fromMillis(ms, { zone });

/** How far a rolling window reaches back, and to which whole unit its end is rounded up. */
const ROLLING: Record<RollingUnit, { back: { hours?: number; days?: number; months?: number }; whole: "hour" | "day" | "month" }> = {
  "24h": { back: { hours: 24 }, whole: "hour" },
  "7d": { back: { days: 7 }, whole: "day" },
  "30d": { back: { days: 30 }, whole: "day" },
  "12m": { back: { months: 12 }, whole: "month" },
};

/**
 * The period of a unit that holds `at`. A rolling window ends at the end of the hour, day or month of `at`
 * (the last 24 hours, the last 7 or 30 days including today, the last 12 months including this one).
 */
export function periodAt(unit: PeriodUnit, at: number, zone: string): Period {
  if (isRolling(unit)) {
    const { back, whole } = ROLLING[unit];
    const end = zoned(at, zone).startOf(whole).plus({ [`${whole}s`]: 1 });
    return { unit, start: end.minus(back).toMillis(), end: end.toMillis() };
  }
  const start = zoned(at, zone).startOf(unit);
  return { unit, start: start.toMillis(), end: start.plus({ [`${unit}s`]: 1 }).toMillis() };
}

/** The period `steps` before (negative) or after (positive) the given one. */
export function shiftPeriod(period: Period, steps: number, zone: string): Period {
  if (isRolling(period.unit)) {
    const { back } = ROLLING[period.unit];
    const times = (d: typeof back) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, (v ?? 0) * steps])) as typeof back;
    const end = zoned(period.end, zone).plus(times(back));
    return { unit: period.unit, start: end.minus(back).toMillis(), end: end.toMillis() };
  }
  const start = zoned(period.start, zone).plus({ [`${period.unit}s`]: steps });
  return periodAt(period.unit, start.toMillis(), zone);
}

/** Whether the period holds the present moment (the "next" arrow is then disabled). */
export function isCurrent(period: Period, now: number): boolean {
  return period.start <= now && now < period.end;
}

/**
 * A short label for the period in the given locale: "za 12 dec", "7 – 13 dec", "december 2026", "2026",
 * "11 dec 15:00 – 12 dec 15:00", "6 – 12 dec", "jan – dec 2026". The app puts "Today", "Last 7 days" and the
 * like in front when it is current.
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
    case "7d":
    case "30d":
      return s.month === last.month && s.year === last.year
        ? `${s.toFormat("d")} – ${last.toFormat(sameYear ? "d MMM" : "d MMM yyyy")}`
        : `${s.toFormat(s.year === last.year ? "d MMM" : "d MMM yyyy")} – ${last.toFormat(sameYear ? "d MMM" : "d MMM yyyy")}`;
    case "12m":
      return s.year === last.year
        ? `${s.toFormat("LLL")} – ${last.toFormat("LLL yyyy")}`
        : `${s.toFormat("LLL yyyy")} – ${last.toFormat("LLL yyyy")}`;
  }
}
