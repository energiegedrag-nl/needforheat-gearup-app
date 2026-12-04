import { describe, expect, it } from "@jest/globals";

import { anchoredCron, formatInterval, intervalKind, intervalMinutes, nextUploadAfter } from "./schedule";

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

  it("runs a schedule with 0 fields from the latest upload", () => {
    const latest = new Date(2026, 11, 4, 12, 7);
    expect(anchoredCron("0 */3 * * *", latest)).toBe("7 */3 * * *");
    expect(anchoredCron("*/10 * * * *", latest)).toBe("*/10 * * * *");
    expect(nextUploadAfter("*/10 * * * *", latest)).toEqual(new Date(2026, 11, 4, 12, 10));
    expect(nextUploadAfter("0 */3 * * *", latest)).toEqual(new Date(2026, 11, 4, 15, 7));
    expect(nextUploadAfter(undefined, latest)).toBeUndefined();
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
