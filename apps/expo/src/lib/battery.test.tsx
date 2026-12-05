import { describe, expect, it } from "@jest/globals";

import { batteryAmount, batteryLevel, batteryNeedsAttention, batteryStatus } from "./battery";

const t = 1796000000;

describe("batteryLevel", () => {
  it("follows the firmware's thresholds", () => {
    expect(batteryLevel(100)).toBe("ok");
    expect(batteryLevel(24)).toBe("day");
    expect(batteryLevel(6)).toBe("today");
    expect(batteryLevel(1)).toBe("critical");
  });
});

describe("batteryStatus", () => {
  it("is undefined for a device without battery data", () => {
    expect(batteryStatus({})).toBeUndefined();
  });

  it("uses the hours left of the latest round", () => {
    const s = batteryStatus({ voltage: { time: t, value: 4.0 }, remaining: { time: t, value: 102.6 } });
    expect(s).toEqual({ level: "ok", hours: 102.6, batteryBase: false, charging: false, time: t });
  });

  it("is on USB when the latest round has no hours left (an older value does not count)", () => {
    const s = batteryStatus({ voltage: { time: t, value: 4.15 }, remaining: { time: t - 600, value: 10 } });
    expect(s?.level).toBe("usb");
    expect(s?.hours).toBeUndefined();
  });

  it("knows a BatteryBASE and whether it charges", () => {
    const s = batteryStatus({
      voltage: { time: t, value: 4.1 },
      cells: { time: t, value: 4.29 },
      charge: { time: t, value: 0.06 },
    });
    expect(s).toMatchObject({ level: "usb", batteryBase: true, charging: true });
    const idle = batteryStatus({
      voltage: { time: t, value: 4.0 },
      remaining: { time: t, value: 300 },
      cells: { time: t, value: 4.29 },
      charge: { time: t, value: 0.0007 },
    });
    expect(idle).toMatchObject({ level: "ok", batteryBase: true, charging: false });
  });

  it("ignores a BatteryBASE reading from another round (taken off)", () => {
    const s = batteryStatus({ voltage: { time: t, value: 4.0 }, remaining: { time: t, value: 20 }, cells: { time: t - 3600, value: 4.2 } });
    expect(s).toMatchObject({ level: "day", batteryBase: false });
  });
});

describe("batteryNeedsAttention", () => {
  it("warns from a day left, not on USB", () => {
    expect(batteryNeedsAttention(batteryStatus({ voltage: { time: t, value: 3.7 }, remaining: { time: t, value: 18 } }))).toBe(true);
    expect(batteryNeedsAttention(batteryStatus({ voltage: { time: t, value: 3.9 }, remaining: { time: t, value: 30 } }))).toBe(false);
    expect(batteryNeedsAttention(batteryStatus({ voltage: { time: t, value: 4.2 } }))).toBe(false);
    expect(batteryNeedsAttention(undefined)).toBe(false);
  });
});

describe("batteryAmount", () => {
  it("rounds as the device does", () => {
    expect(batteryAmount(300)).toEqual({ unit: "days", count: 13 });
    expect(batteryAmount(18.4)).toEqual({ unit: "hours", count: 18 });
    expect(batteryAmount(1.5)).toEqual({ unit: "less", count: 2 });
  });
});
