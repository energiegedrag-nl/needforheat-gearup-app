import { describe, expect, it } from "@jest/globals";

import {
  cronForInterval,
  deviceSchedule,
  formatInterval,
  intervalKind,
  intervalMinutes,
  missedUploads,
  nextUploadAfter,
  retryWaits,
} from "./schedule";

const words = { minutes: (n: number) => `${n} min`, hours: (n: number) => `${n} uur`, days: (n: number) => `${n} dag` };

describe("schedules", () => {
  it("measures the interval of a schedule", () => {
    const from = new Date(2026, 11, 4, 9, 7);
    expect(intervalMinutes("*/10 * * * *", from)).toBe(10);
    expect(intervalMinutes("0 */3 * * *", from)).toBe(180);
    expect(intervalMinutes("0 0 * * *", from)).toBe(1440);
    expect(intervalMinutes("", from)).toBeUndefined();
    expect(intervalMinutes(null, from)).toBeUndefined();
    expect(intervalMinutes("not a cron", from)).toBeUndefined();
  });

  it("expects the next upload at the next clock time of the schedule", () => {
    const latest = new Date(2026, 11, 4, 12, 4);
    expect(nextUploadAfter("*/10 * * * *", latest)).toEqual(new Date(2026, 11, 4, 12, 10));
    expect(nextUploadAfter("0 */3 * * *", latest)).toEqual(new Date(2026, 11, 4, 15, 0));
    expect(nextUploadAfter(undefined, latest)).toBeUndefined();
  });

  it("counts a missed upload only one measurement interval after its clock time", () => {
    const latest = new Date(2026, 11, 4, 12, 4);
    const at = (h: number, m: number) => new Date(2026, 11, 4, h, m);
    expect(missedUploads("0 */3 * * *", latest, at(15, 9), 10)).toBe(0);
    expect(missedUploads("0 */3 * * *", latest, at(15, 10), 10)).toBe(1);
    expect(missedUploads("0 */3 * * *", latest, at(21, 30), 10)).toBe(3);
    expect(missedUploads("*/10 * * * *", new Date(2026, 0, 1), at(12, 0))).toBe(10);
    expect(missedUploads("not a cron", latest, at(13, 0))).toBeUndefined();
  });

  it("names an interval in its largest whole unit", () => {
    expect(formatInterval(10, words)).toBe("10 min");
    expect(formatInterval(90, words)).toBe("90 min");
    expect(formatInterval(180, words)).toBe("3 uur");
    expect(formatInterval(1440, words)).toBe("1 dag");
    expect(formatInterval(2880, words)).toBe("48 uur");
  });

  it("picks the interval sentence", () => {
    expect(intervalKind(10, 180)).toBe("split");
    expect(intervalKind(10, 10)).toBe("same");
    expect(intervalKind(undefined, 10)).toBe("upload");
    expect(intervalKind(10, undefined)).toBeUndefined();
  });

  it("uses the intervals and offset a device reports", () => {
    expect(cronForInterval(600)).toBe("*/10 * * * *");
    expect(cronForInterval(10800)).toBe("0 */3 * * *");
    expect(cronForInterval(86400)).toBe("0 0 * * *");
    expect(cronForInterval(700)).toBeUndefined();
    expect(cronForInterval(undefined)).toBeUndefined();
    const fallback = deviceSchedule("*/10 * * * *", "0 */3 * * *", {});
    expect(fallback).toEqual({ measurement: "*/10 * * * *", upload: "0 */3 * * *", offsetMinutes: 0 });
    const own = deviceSchedule("*/10 * * * *", "*/10 * * * *", { measureS: 600, uploadS: 10800, offsetS: 420 });
    expect(own).toEqual({ measurement: "*/10 * * * *", upload: "0 */3 * * *", offsetMinutes: 7 });
  });

  it("expects the upload at the slot plus the offset", () => {
    const sent = new Date(2026, 11, 4, 12, 7);
    expect(nextUploadAfter("0 */3 * * *", sent, 7)).toEqual(new Date(2026, 11, 4, 15, 7));
    expect(nextUploadAfter("0 */3 * * *", new Date(2026, 11, 4, 12, 3), 7)).toEqual(new Date(2026, 11, 4, 12, 7));
    // Missed only one measurement interval after 15:07.
    expect(missedUploads("0 */3 * * *", sent, new Date(2026, 11, 4, 15, 16), 10, 10, 7)).toBe(0);
    expect(missedUploads("0 */3 * * *", sent, new Date(2026, 11, 4, 15, 18), 10, 10, 7)).toBe(1);
  });

  it("follows the firmware's retry rule", () => {
    expect(retryWaits(10, 180)).toEqual([10, 20, 40, 80]);
    expect(retryWaits(10, 60)).toEqual([10, 20]);
    expect(retryWaits(10, 10)).toEqual([]);
    expect(retryWaits(undefined, 180)).toEqual([]);
  });
});
