import { describe, expect, it } from "@jest/globals";

import {
  formatUpdatedAt,
  isServerUnreachable,
  isUsableQueryCache,
  QUERY_CACHE_MAX_AGE_MS,
  QUERY_CACHE_VERSION,
  SERVER_BACKOFF_BASE_MS,
  SERVER_BACKOFF_MAX_MS,
  serverBackoffMs,
  shouldPersistQuery,
} from "./policy";

describe("which data stays on the phone between starts", () => {
  it("keeps what the home screen needs, never keys, Wi-Fi or measurements", () => {
    expect(shouldPersistQuery(["user"], "success")).toBe(true);
    expect(shouldPersistQuery(["devices"], "success")).toBe(true);
    expect(shouldPersistQuery(["energy_queries"], "success")).toBe(true);
    expect(shouldPersistQuery(["cloud-feeds"], "success")).toBe(true);
    expect(shouldPersistQuery(["apikey", "EP-online"], "success")).toBe(false);
    expect(shouldPersistQuery(["wifiNetworks", "FE2E-979798"], "success")).toBe(false);
    expect(shouldPersistQuery(["measurementsSchema", "x", {}], "success")).toBe(false);
    expect(shouldPersistQuery(["devices"], "error")).toBe(false);
  });

  it("keeps what the measurements screen needs to draw its charts", () => {
    expect(shouldPersistQuery(["properties", "776B-979798"], "success")).toBe(true);
    expect(shouldPersistQuery(["remoteCharts", "nfh-living-room-module-firmware"], "success")).toBe(true);
    expect(shouldPersistQuery(["propertyLabels", "nl-NL"], "success")).toBe(true);
  });

  it("keeps the charts of current periods, not those of past periods", () => {
    const current = ["measurementsSchema", "chart", "device", "776B-979798", { property: 1, start: "x" }];
    const past = ["measurementsSchema", "chart", "device", "776B-979798", { property: 1, start: "x", end: "y" }];
    expect(shouldPersistQuery(current, "success")).toBe(true);
    expect(shouldPersistQuery(past, "success")).toBe(false);
  });

  it("keeps the last data of a query whose refresh failed", () => {
    expect(shouldPersistQuery(["devices"], "error", true)).toBe(true);
    expect(shouldPersistQuery(["devices"], "error", false)).toBe(false);
  });

  it("restores a saved cache only in the current format and when not too old", () => {
    const now = 1_800_000_000_000;
    const ok = { version: QUERY_CACHE_VERSION, savedAt: now - 1000, state: {} };
    expect(isUsableQueryCache(ok, now)).toBe(true);
    expect(isUsableQueryCache({ ...ok, version: QUERY_CACHE_VERSION + 1 }, now)).toBe(false);
    expect(isUsableQueryCache({ ...ok, savedAt: now - QUERY_CACHE_MAX_AGE_MS - 1 }, now)).toBe(false);
    expect(isUsableQueryCache({ ...ok, savedAt: now + 60_000 }, now)).toBe(false);
    expect(isUsableQueryCache(null, now)).toBe(false);
  });
});

describe("when the data on screen is from", () => {
  const days = "zo,ma,di,wo,do,vr,za".split(",");
  it("shows the time today, the weekday this week, else the date", () => {
    const now = new Date(2026, 10, 21, 15, 0).getTime(); // Saturday 21-11-2026 15:00
    expect(formatUpdatedAt(new Date(2026, 10, 21, 14, 32).getTime(), now, days)).toBe("14:32");
    expect(formatUpdatedAt(new Date(2026, 10, 18, 9, 5).getTime(), now, days)).toBe("wo 09:05");
    expect(formatUpdatedAt(new Date(2026, 10, 10, 9, 5).getTime(), now, days)).toBe("10-11 09:05");
  });
});

describe("backoff while the server is unreachable", () => {
  it("doubles from one minute to at most 30", () => {
    expect(serverBackoffMs(0)).toBe(0);
    expect(serverBackoffMs(1)).toBe(SERVER_BACKOFF_BASE_MS);
    expect(serverBackoffMs(2)).toBe(2 * SERVER_BACKOFF_BASE_MS);
    expect(serverBackoffMs(4)).toBe(8 * SERVER_BACKOFF_BASE_MS);
    expect(serverBackoffMs(10)).toBe(SERVER_BACKOFF_MAX_MS);
  });

  it("counts no network and 5xx, not a wrong request (4xx)", () => {
    expect(isServerUnreachable(new TypeError("Network request failed"))).toBe(true);
    expect(isServerUnreachable(Object.assign(new Error("x"), { status: 502 }))).toBe(true);
    expect(isServerUnreachable(Object.assign(new Error("x"), { status: 404 }))).toBe(false);
    expect(isServerUnreachable(new Error("parse"))).toBe(false);
  });
});
