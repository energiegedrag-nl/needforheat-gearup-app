import cronParser from "cron-parser";

/**
 * Measurement and upload schedules of a data source, as the server gives them per data source type
 * (`measurement_schedule`, `upload_schedule`: cron expressions). A device may measure every 10 minutes
 * and upload every few hours (upload interval = n × measurement interval, needforheat-server-api #interval).
 */

/**
 * A device uploads at the clock times of its upload schedule ("0 */3 * * *": 12:00, 15:00, ...), each device a
 * fixed few minutes later so they do not all send at once (generic firmware #batch/#upload). The next upload is
 * the first scheduled time after the latest upload; the device's own offset is covered by the grace in
 * missedUploads.
 */
export function nextUploadAfter(cron: string | null | undefined, latestUpload: Date): Date | undefined {
  if (!cron) return undefined;
  try {
    return cronParser.parseExpression(cron, { currentDate: latestUpload }).next().toDate();
  } catch {
    return undefined;
  }
}

/**
 * Scheduled uploads missed since the latest upload, at most `cap`. A slot counts as missed only `graceMinutes`
 * after its clock time (the device's offset and the time to measure and send: one measurement interval).
 */
export function missedUploads(
  cron: string | null | undefined,
  latestUpload: Date,
  now: Date,
  graceMinutes = 0,
  cap = 10
): number | undefined {
  if (!cron) return undefined;
  try {
    const it = cronParser.parseExpression(cron, { currentDate: latestUpload });
    let missed = 0;
    while (missed < cap) {
      if (it.next().toDate().getTime() + graceMinutes * 60000 > now.getTime()) break;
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
