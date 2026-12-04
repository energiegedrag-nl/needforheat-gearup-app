import { describe, expect, it } from "@jest/globals";

import { formatInterval, intervalKind, intervalMinutes, missedUploads, nextUploadAfter } from "./schedule";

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

  it("expects the next upload one interval after the latest, in the device's own rhythm", () => {
    const latest = new Date(2026, 11, 4, 12, 7);
    expect(nextUploadAfter("*/10 * * * *", latest)).toEqual(new Date(2026, 11, 4, 12, 17));
    expect(nextUploadAfter("0 */3 * * *", latest)).toEqual(new Date(2026, 11, 4, 15, 7));
    expect(nextUploadAfter(undefined, latest)).toBeUndefined();
  });

  it("counts missed uploads after one measurement interval of grace", () => {
    const latest = new Date(2026, 11, 4, 12, 7);
    const at = (h: number, m: number) => new Date(2026, 11, 4, h, m);
    expect(missedUploads(latest, at(15, 10), 180, 10)).toBe(0);
    expect(missedUploads(latest, at(15, 18), 180, 10)).toBe(1);
    expect(missedUploads(latest, at(21, 18), 180, 10)).toBe(3);
    expect(missedUploads(latest, at(12, 18), 10)).toBe(1);
    expect(missedUploads(new Date(2026, 0, 1), at(12, 0), 10)).toBe(10);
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
});
