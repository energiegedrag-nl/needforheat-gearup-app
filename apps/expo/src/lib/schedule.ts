import cronParser from "cron-parser";

/**
 * Measurement and upload schedules of a data source, as the server gives them per data source type
 * (`measurement_schedule`, `upload_schedule`: cron expressions). A device may measure every 10 minutes
 * and upload every few hours (upload interval = n × measurement interval, needforheat-server-api #interval).
 */

/**
 * A field "0" in the server's cron expression means "at the minute/hour/... of the latest upload": the
 * schedule runs relative to the device's own rhythm, not to the clock. Fill those fields in from `anchor`.
 */
export function anchoredCron(cron: string, anchor: Date): string {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5 || !parts.includes("0")) return cron;
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
  return [
    minute === "0" ? anchor.getMinutes().toString() : minute,
    hour === "0" ? anchor.getHours().toString() : hour,
    dayOfMonth === "0" ? anchor.getDate().toString() : dayOfMonth,
    month === "0" ? (anchor.getMonth() + 1).toString() : month,
    dayOfWeek === "0" ? anchor.getDay().toString() : dayOfWeek,
  ].join(" ");
}

/** The first scheduled upload after `latestUpload`, or undefined without a valid schedule. */
export function nextUploadAfter(cron: string | null | undefined, latestUpload: Date): Date | undefined {
  if (!cron) return undefined;
  try {
    return cronParser.parseExpression(anchoredCron(cron, latestUpload), { currentDate: latestUpload }).next().toDate();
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
