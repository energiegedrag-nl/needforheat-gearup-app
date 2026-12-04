import cronParser from "cron-parser";

/**
 * Measurement and upload schedules of a data source, as the server gives them per data source type
 * (`measurement_schedule`, `upload_schedule`: cron expressions). A device may measure every 10 minutes
 * and upload every few hours (upload interval = n × measurement interval, needforheat-server-api #interval).
 */

/**
 * A device uploads one upload interval after its previous upload, in its own rhythm, not at the clock times a cron
 * expression names (a device that started at 12:07 with "every 3 hours" sends at 15:07, not at 15:00). So the
 * schedule only gives the interval; the next upload is the latest upload plus that interval.
 */
export function nextUploadAfter(cron: string | null | undefined, latestUpload: Date): Date | undefined {
  const minutes = intervalMinutes(cron, latestUpload);
  return minutes ? new Date(latestUpload.getTime() + minutes * 60000) : undefined;
}

/**
 * Missed uploads since the latest one, at most `cap`. A device sends after it measured, so an upload counts as
 * missed only after one more `graceMinutes` (its measurement interval).
 */
export function missedUploads(latestUpload: Date, now: Date, uploadMinutes: number, graceMinutes = 0, cap = 10): number {
  const late = now.getTime() - latestUpload.getTime() - graceMinutes * 60000;
  if (late < uploadMinutes * 60000) return 0;
  return Math.min(cap, Math.floor(late / (uploadMinutes * 60000)));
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
