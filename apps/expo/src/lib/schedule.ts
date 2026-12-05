import cronParser from "cron-parser";

/**
 * Measurement and upload schedules of a data source, as the server gives them per data source type
 * (`measurement_schedule`, `upload_schedule`: cron expressions). A device may measure every 10 minutes
 * and upload every few hours (upload interval = n × measurement interval, needforheat-server-api #interval).
 */

/**
 * A device uploads at the clock times of its upload schedule (every 3 hours: 12:00, 15:00, ...), each device a
 * fixed few minutes later so they do not all send at once (generic firmware #batch/#upload): the device reports that
 * offset as `upload_offset__s`. The next upload is the first scheduled time plus offset after the latest upload.
 */
export function nextUploadAfter(
  cron: string | null | undefined,
  latestUpload: Date,
  offsetMinutes = 0
): Date | undefined {
  if (!cron) return undefined;
  const offset = offsetMinutes * 60000;
  try {
    const slot = cronParser.parseExpression(cron, { currentDate: new Date(latestUpload.getTime() - offset) }).next();
    return new Date(slot.toDate().getTime() + offset);
  } catch {
    return undefined;
  }
}

/**
 * Scheduled uploads missed since the latest upload, at most `cap`. A slot counts as missed only `graceMinutes`
 * after its clock time plus the device's offset (the time to measure and send: one measurement interval).
 */
export function missedUploads(
  cron: string | null | undefined,
  latestUpload: Date,
  now: Date,
  graceMinutes = 0,
  cap = 10,
  offsetMinutes = 0
): number | undefined {
  if (!cron) return undefined;
  const offset = offsetMinutes * 60000;
  try {
    const it = cronParser.parseExpression(cron, { currentDate: new Date(latestUpload.getTime() - offset) });
    let missed = 0;
    while (missed < cap) {
      if (it.next().toDate().getTime() + offset + graceMinutes * 60000 > now.getTime()) break;
      missed++;
    }
    return missed;
  } catch {
    return undefined;
  }
}

/**
 * The interval of a schedule in minutes: the time between its next two runs after `from`. Undefined
 * without a valid schedule. For an irregular schedule (such as "0 8,20 * * *") this is the next gap.
 */
export function intervalMinutes(cron: string | null | undefined, from: Date = new Date()): number | undefined {
  if (!cron) return undefined;
  try {
    const it = cronParser.parseExpression(cron, { currentDate: from });
    const a = it.next().toDate().getTime();
    const b = it.next().toDate().getTime();
    const minutes = Math.round((b - a) / 60000);
    return minutes > 0 ? minutes : undefined;
  } catch {
    return undefined;
  }
}

export type IntervalWords = { minutes: (n: number) => string; hours: (n: number) => string; days: (n: number) => string };

/** "10 min", "3 uur", "dag": minutes, else whole hours; exactly one day as a day (no plural forms needed). */
export function formatInterval(minutes: number, words: IntervalWords): string {
  if (minutes === 1440) return words.days(1);
  if (minutes % 60 === 0) return words.hours(minutes / 60);
  return words.minutes(minutes);
}

/** Which interval sentence fits: both known and different, the same, only the upload interval, or none. */
export function intervalKind(
  measure: number | undefined,
  upload: number | undefined
): "split" | "same" | "upload" | undefined {
  if (!upload) return undefined;
  if (!measure) return "upload";
  return measure === upload ? "same" : "split";
}

/** The intervals a device reports itself (generic firmware #batch): `measurement_interval__s`, `upload_interval__s`,
 * `upload_offset__s`. Missing when the firmware is older or nothing arrived yet. */
export type ReportedIntervals = { measureS?: number; uploadS?: number; offsetS?: number };

/**
 * A cron expression for an interval the firmware reports in seconds, at the clock times the firmware uses
 * (multiples of the interval from local midnight): 600 → every 10 minutes, 10800 → 0:00, 3:00, 6:00 ...
 * Undefined for an interval that does not divide an hour or a day evenly.
 */
export function cronForInterval(seconds?: number): string | undefined {
  if (!seconds || seconds <= 0 || seconds % 60 !== 0) return undefined;
  const minutes = seconds / 60;
  if (minutes < 60) return 60 % minutes === 0 ? `*/${minutes} * * * *` : undefined;
  if (minutes % 60 !== 0) return undefined;
  const hours = minutes / 60;
  if (hours === 24) return "0 0 * * *";
  return hours < 24 && 24 % hours === 0 ? `0 */${hours} * * *` : undefined;
}

export type DeviceSchedule = {
  measurement?: string | null;
  upload?: string | null;
  /** Minutes after each scheduled clock time that this device uploads. */
  offsetMinutes: number;
};

/** The schedules to expect from one device: what it reports itself, else its data source type's schedules. */
export function deviceSchedule(
  measurementSchedule: string | null | undefined,
  uploadSchedule: string | null | undefined,
  reported?: ReportedIntervals
): DeviceSchedule {
  return {
    measurement: cronForInterval(reported?.measureS) ?? measurementSchedule,
    upload: cronForInterval(reported?.uploadS) ?? uploadSchedule,
    offsetMinutes: Math.max(0, (reported?.offsetS ?? 0) / 60),
  };
}

/**
 * The firmware's retry rule on battery after a failed upload (generic firmware #batch): a new try after 1, 2, 4, 8 ...
 * measurement rounds, as long as it comes before the next scheduled upload. Returns the waits in minutes
 * (10 min / 3 h: 10, 20, 40, 80).
 */
export function retryWaits(measureMinutes: number | undefined, uploadMinutes: number | undefined): number[] {
  if (!measureMinutes || !uploadMinutes || measureMinutes >= uploadMinutes) return [];
  const waits: number[] = [];
  let total = 0;
  for (let rounds = 1; total + rounds * measureMinutes < uploadMinutes; rounds *= 2) {
    waits.push(rounds * measureMinutes);
    total += rounds * measureMinutes;
  }
  return waits;
}
