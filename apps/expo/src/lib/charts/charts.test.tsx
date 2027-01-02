import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { Settings } from "luxon";

import { chooseBucket, completeMeter, endsInGap, fitsQuarters, linePoints, meterBars, splitAtGaps, timelineBands, typicalInterval } from "./buckets";
import { catalogOf, chartTitles, mergeCatalogs, valueText } from "./catalog";
import { chartFor, groupAcrossSources, groupProperties, isCharted } from "./kinds";
import { serverAggregate, toReadings } from "./readings";
import { layoutChart, ChartInput } from "./layout";
import { counterpart, defaultPeriodUnit, isCurrent, periodAt, periodLabel, shiftPeriod } from "./periods";
import { decimals, niceStep, niceTicks, timeTicks, valueDomain } from "./ticks";

const ZONE = "Europe/Amsterdam";
const H = 3600_000;
const D = 24 * H;
/** Saturday 12 December 2026, 14:35 in Amsterdam (13:35 UTC). */
const NOW = Date.UTC(2026, 11, 12, 13, 35);

// The labels leave out the current year, so the tests may not depend on the real date.
const realNow = Settings.now;
beforeEach(() => {
  Settings.now = () => NOW;
});
afterEach(() => {
  Settings.now = realNow;
});

describe("chart kind from the property name", () => {
  it("draws measurements as lines with their unit", () => {
    expect(chartFor("temp_in__degC")).toMatchObject({ kind: "line", unit: "°C", factor: 1, step: false });
    expect(chartFor("co2__ppm")).toMatchObject({ kind: "line", unit: "ppm" });
  });

  it("shows fractions as percentages between 0 and 100", () => {
    expect(chartFor("rel_humidity__0")).toMatchObject({ kind: "line", unit: "%", factor: 100, bounds: [0, 100] });
  });

  it("draws counts of persons in steps", () => {
    expect(chartFor("occupancy__p")).toMatchObject({ kind: "line", unit: "p", step: true });
  });

  it("draws meter readings as bars of the change", () => {
    expect(chartFor("g_use_cum__m3")).toMatchObject({ kind: "bars", unit: "m³" });
    expect(chartFor("e_use_lo_cum__kWh")).toMatchObject({ kind: "bars", unit: "kWh", group: "e_use_cum__kWh" });
  });

  it("draws states as a timeline", () => {
    expect(chartFor("heating_on__bool").kind).toBe("timeline");
    expect(chartFor("mode__cat").kind).toBe("timeline");
  });

  it("takes the texts of a category from charts.json of the firmware", () => {
    const values = { NiMH: { "nl-NL": "Oplaadbaar (NiMH)", "en-US": "Rechargeable (NiMH)" }, alkaline: { "nl-NL": "Alkaline", "en-US": "Alkaline" } };
    const catalog = mergeCatalogs([{ properties: [{ match: "bbase_cells_type__cat", level: "diagnostic", values }] }]);
    const [group] = groupProperties(["bbase_cells_type__cat"], catalog);
    expect(group).toMatchObject({ kind: "timeline", unit: "", level: "diagnostic" });
    expect(group.members[0].values).toEqual(values);
    // Without charts.json it is still a timeline, with the values as the firmware sends them.
    expect(groupProperties(["bbase_cells_type__cat"])[0].kind).toBe("timeline");
  });

  it("reads a value of a category as charts.json says, also without regard to case", () => {
    const values = { "1": { "nl-NL": "Oplaadbaar (NiMH)", "en-US": "Rechargeable (NiMH)" }, alkaline: { "en-US": "Alkaline" } };
    expect(valueText(values, "1", "nl-NL")).toBe("Oplaadbaar (NiMH)");
    expect(valueText(values, "Alkaline", "nl-NL")).toBe("Alkaline");
    expect(valueText(values, "2", "nl-NL")).toBeUndefined();
    expect(valueText(undefined, "1", "nl-NL")).toBeUndefined();
  });

  it("draws an older category uploaded as a code as a timeline when charts.json gives its values", () => {
    const values = { "1": { "nl-NL": "Oplaadbaar (NiMH)", "en-US": "Rechargeable (NiMH)" } };
    const catalog = mergeCatalogs([{ properties: [{ match: "bbase_cells_type", level: "diagnostic", values }, { match: "bbase_.*", level: "diagnostic" }] }]);
    const kindOf = (property: string) => groupProperties([property], catalog)[0].kind;
    expect(kindOf("bbase_cells_type")).toBe("timeline");
    // Other numbers without a unit stay lines.
    expect(kindOf("bbase_starts")).toBe("line");
  });

  it("offers no chart for settings and diagnostics", () => {
    expect(isCharted("upload_interval__s")).toBe(false);
    expect(isCharted("measurement_interval__s")).toBe(false);
    expect(isCharted("booted_fw")).toBe(false);
    expect(isCharted("dsmr_version__0")).toBe(false);
    expect(isCharted("dsmr_version__cat")).toBe(false);
    expect(isCharted("e_meter_time__str")).toBe(false);
    expect(isCharted("battery_remaining__h")).toBe(true);
  });

  it("stacks the tariffs of one meter, off-peak first, and puts use and return in one chart", () => {
    const groups = groupProperties([
      "e_use_hi_cum__kWh",
      "e_use_lo_cum__kWh",
      "e_ret_lo_cum__kWh",
      "e_ret_hi_cum__kWh",
      "g_use_cum__m3",
      "dsmr_version__0",
      "temp_in__degC",
    ]);
    expect(groups.map(g => g.key)).toEqual(["main__C", "electricity", "g_use_cum__m3"]);
    expect(groups[1].members.map(m => m.property)).toEqual(["e_use_lo_cum__kWh", "e_use_hi_cum__kWh", "e_ret_lo_cum__kWh", "e_ret_hi_cum__kWh"]);
    expect(groups[1].members.map(m => !!m.below)).toEqual([false, false, true, true]);
  });
});

describe("main, more and diagnostic charts (catalog)", () => {
  const lrm = [
    "battery_voltage__V",
    "bbase_cells__V",
    "battery_soc__0",
    "rel_humidity__0",
    "occupancy__p",
    "temp_in__degC",
    "co2__ppm",
    "co2_cal_correction__ppm",
    "upload_interval__s",
    "heat_tr_building_cond__W_K_1",
  ];

  it("knows the level of a property, with unknown properties under 'more'", () => {
    expect(catalogOf("co2__ppm").level).toBe("main");
    expect(catalogOf("e_ret_hi_cum__kWh")).toMatchObject({ level: "main", chart: "electricity", below: true });
    expect(catalogOf("bbase_charge__A").level).toBe("diagnostic");
    expect(catalogOf("something_new__W").level).toBe("more");
  });

  it("shows main charts first, in the order of the manual, then more, then diagnostics", () => {
    const groups = groupProperties(lrm);
    expect(groups.map(g => [g.level, g.members.map(m => m.property).join("+")])).toEqual([
      ["main", "co2__ppm"],
      ["main", "temp_in__degC"],
      ["main", "rel_humidity__0"],
      ["main", "occupancy__p"],
      ["more", "heat_tr_building_cond__W_K_1"],
      ["diagnostic", "battery_voltage__V+bbase_cells__V"],
      ["diagnostic", "battery_soc__0"],
      ["diagnostic", "co2_cal_correction__ppm"],
    ]);
  });

  it("puts lines of the same unit and level in one chart, as Home Assistant does", () => {
    const groups = groupProperties(["temp_in__degC", "temp_out__degC", "co2__ppm"], [
      { match: /^temp_(in|out)__degC$/, level: "main" },
      { match: /^co2__ppm$/, level: "main" },
    ]);
    const temps = groups.find(g => g.members.length === 2);
    expect(temps?.members.map(m => m.property)).toEqual(["temp_in__degC", "temp_out__degC"]);
  });
});

describe("periods", () => {
  it("opens meters on a week and the rest on the last 24 hours", () => {
    expect(defaultPeriodUnit("bars")).toBe("7d");
    expect(defaultPeriodUnit("line")).toBe("24h");
    expect(defaultPeriodUnit("timeline")).toBe("24h");
  });

  it("takes calendar periods in the home time zone, weeks from Monday", () => {
    const day = periodAt("day", NOW, ZONE);
    expect(new Date(day.start).toISOString()).toBe("2026-12-11T23:00:00.000Z");
    expect(day.end - day.start).toBe(D);
    const week = periodAt("week", NOW, ZONE);
    expect(new Date(week.start).toISOString()).toBe("2026-12-06T23:00:00.000Z"); // Monday 7 December
    const month = periodAt("month", NOW, ZONE);
    expect(new Date(month.end).toISOString()).toBe("2026-12-31T23:00:00.000Z");
  });

  it("ends the last 24 hours on the next whole hour", () => {
    const p = periodAt("24h", NOW, ZONE);
    expect(new Date(p.end).toISOString()).toBe("2026-12-12T14:00:00.000Z");
    expect(p.end - p.start).toBe(D);
  });

  it("steps back and forth, also over the change to summer time", () => {
    const march = periodAt("day", Date.UTC(2026, 2, 29, 12), ZONE); // 29 March: 23 hours
    expect(march.end - march.start).toBe(23 * H);
    const next = shiftPeriod(march, 1, ZONE);
    expect(next.end - next.start).toBe(D);
    const lastWeek = shiftPeriod(periodAt("week", NOW, ZONE), -1, ZONE);
    expect(new Date(lastWeek.start).toISOString()).toBe("2026-11-29T23:00:00.000Z");
    expect(isCurrent(periodAt("week", NOW, ZONE), NOW)).toBe(true);
    expect(isCurrent(lastWeek, NOW)).toBe(false);
  });

  it("takes rolling windows of whole hours, days and months, as Home Assistant's now-24h, now-7d, now-12m", () => {
    const days7 = periodAt("7d", NOW, ZONE);
    expect(days7.end).toBe(Date.UTC(2026, 11, 12, 23)); // midnight after today, Amsterdam
    expect(days7.end - days7.start).toBe(7 * D);
    expect(periodAt("30d", NOW, ZONE).start).toBe(Date.UTC(2026, 10, 12, 23));
    const months12 = periodAt("12m", NOW, ZONE);
    expect(months12.start).toBe(Date.UTC(2025, 11, 31, 23)); // 1 January 2026
    expect(months12.end).toBe(Date.UTC(2026, 11, 31, 23)); // 1 January 2027
    expect(shiftPeriod(days7, -1, ZONE).end).toBe(days7.start);
    expect(shiftPeriod(months12, -1, ZONE).start).toBe(Date.UTC(2024, 11, 31, 23));
    expect(isCurrent(days7, NOW)).toBe(true);
    expect(counterpart("7d")).toBe("week");
    expect(counterpart("year")).toBe("12m");
  });

  it("labels periods in the language of the app", () => {
    expect(periodLabel(periodAt("7d", NOW, ZONE), "nl", ZONE)).toBe("6 – 12 dec");
    expect(periodLabel(periodAt("30d", NOW, ZONE), "nl", ZONE)).toBe("13 nov – 12 dec");
    expect(periodLabel(periodAt("12m", NOW, ZONE), "nl", ZONE)).toBe("jan – dec 2026");
    expect(periodLabel(periodAt("day", NOW, ZONE), "nl", ZONE)).toBe("za 12 dec");
    expect(periodLabel(periodAt("week", NOW, ZONE), "nl", ZONE)).toBe("7 – 13 dec");
    expect(periodLabel(periodAt("month", NOW, ZONE), "en", ZONE)).toBe("December 2026");
    expect(periodLabel(periodAt("year", NOW, ZONE), "nl", ZONE)).toBe("2026");
  });

  it("adds the year to periods in another year", () => {
    Settings.now = () => Date.UTC(2027, 0, 1, 12);
    expect(periodLabel(periodAt("7d", NOW, ZONE), "nl", ZONE)).toBe("6 – 12 dec 2026");
    expect(periodLabel(periodAt("day", NOW, ZONE), "nl", ZONE)).toBe("za 12 dec 2026");
  });
});

describe("value axis", () => {
  it("uses round steps", () => {
    expect(niceStep(10, 5)).toBe(2);
    expect(niceStep(3, 5)).toBe(1);
    expect(niceStep(0.9, 4)).toBe(0.25);
    expect(niceStep(800, 4)).toBe(200);
  });

  it("covers the data with whole steps", () => {
    const t = niceTicks({ min: 18.3, max: 21.7 }, 4);
    expect(t.ticks).toEqual([18, 19, 20, 21, 22]);
    expect(t.decimals).toBe(0);
    expect(niceTicks({ min: 0, max: 0.9 }, 4).decimals).toBe(2);
  });

  it("puts a flat line in the middle", () => {
    const t = niceTicks({ min: 20, max: 20 }, 4);
    expect(t.min).toBeLessThan(20);
    expect(t.max).toBeGreaterThan(20);
  });

  it("starts bars at zero, lines not, and stays inside bounds", () => {
    expect(valueDomain([3, 5], { fromZero: true })).toEqual({ min: 0, max: 5 });
    expect(valueDomain([19, 21]).min).toBeGreaterThan(18);
    expect(valueDomain([2, 99], { bounds: [0, 100] }).max).toBe(100);
    expect(decimals(2.5)).toBe(1);
  });
});

describe("time axis", () => {
  it("puts ticks on whole hours with the day at midnight", () => {
    const p = periodAt("24h", NOW, ZONE);
    const ticks = timeTicks(p.start, p.end, 320, ZONE, "nl");
    expect(ticks.length).toBeGreaterThanOrEqual(4);
    expect(ticks.length).toBeLessThanOrEqual(6);
    expect(ticks.every(t => /^\d\d:00$|^[a-z]{2} \d+$/.test(t.label))).toBe(true);
    expect(ticks.find(t => t.major)?.label).toBe("za 12");
  });

  it("puts ticks on days in a week and months in a year", () => {
    const week = periodAt("week", NOW, ZONE);
    const days = timeTicks(week.start, week.end, 420, ZONE, "nl");
    expect(days[0].label).toBe("7 dec");
    expect(days[1].label).toBe("di 8");
    const year = periodAt("year", NOW, ZONE);
    const months = timeTicks(year.start, year.end, 340, ZONE, "en");
    expect(months[0].label).toBe("Jan 2026");
    expect(months.length).toBeLessThanOrEqual(7);
  });
});

describe("buckets", () => {
  const every10min = (from: number, to: number, f: (t: number) => number) => {
    const out = [];
    for (let t = from; t < to; t += 10 * 60_000) out.push({ time: t, value: f(t) });
    return out;
  };

  it("chooses finer buckets when zoomed in", () => {
    expect(chooseBucket("line", D, 144)).toBe("raw");
    expect(chooseBucket("line", D, 1440)).toBe("5m");
    expect(chooseBucket("line", 7 * D, 1000)).toBe("hour");
    expect(chooseBucket("line", 365 * D, 1000)).toBe("week");
    expect(chooseBucket("bars", 12 * H, 0)).toBe("15m");
    expect(chooseBucket("bars", D, 0)).toBe("hour");
    expect(chooseBucket("bars", 7 * D, 0)).toBe("day");
    expect(chooseBucket("bars", 365 * D, 0)).toBe("month");
  });

  it("averages per hour with min and max", () => {
    const start = Date.UTC(2026, 11, 12, 0);
    const readings = every10min(start, start + 2 * H, t => (t - start) / 60_000);
    const points = linePoints(readings, "hour", ZONE);
    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ min: 0, max: 50, mean: 25, n: 6 });
  });

  it("never draws a mean after the last measurement of its bucket", () => {
    const start = Date.UTC(2026, 11, 12, 0);
    // A full hour, then an hour with readings up to 01:10 only.
    const points = linePoints(every10min(start, start + H + 15 * 60_000, () => 1), "hour", ZONE);
    expect(points[0].time).toBe(start + H / 2);
    expect(points[1].time).toBe(start + H + 10 * 60_000);
    // A bucket of the server: its time is the start, its last measurement at 01:20.
    const server = linePoints([{ time: start + H, value: 1, n: 3, last: start + H + 20 * 60_000 }], "hour", ZONE);
    expect(server[0].time).toBe(start + H + 20 * 60_000);
  });

  it("breaks a line where data is missing", () => {
    const start = Date.UTC(2026, 11, 12, 0);
    const readings = [...every10min(start, start + H, () => 1), ...every10min(start + 3 * H, start + 4 * H, () => 2)];
    const parts = splitAtGaps(linePoints(readings, "raw", ZONE), typicalInterval(readings));
    expect(parts).toHaveLength(2);
  });

  it("turns meter readings into use per bucket, counting from the reading before", () => {
    const day = periodAt("day", NOW, ZONE);
    const readings = [
      { time: day.start - H, value: 100 },
      { time: day.start + 30 * 60_000, value: 100.4 },
      { time: day.start + 90 * 60_000, value: 101 },
      { time: day.start + 150 * 60_000, value: 100 }, // a new meter: no use, not negative use
    ];
    const bars = meterBars(readings, "hour", ZONE, day.start, day.end);
    // The use between two readings in different hours is divided by time over those hours.
    expect(bars.map(b => b.value)).toEqual([0.433333, 0.3, 0]);
  });

  it("puts a change of tariff on the hour in the right bars, per hour and per quarter", () => {
    // As the P1 module reads: a few seconds after each 5 minutes; the tariff changes at 23:00, the meter counts per 0.001.
    const change = Date.UTC(2026, 11, 11, 22);
    const kwh = (t: number) => Math.round(((t - change) / H) * 600) / 1000;
    const lo: { time: number; value: number }[] = [];
    const hi: { time: number; value: number }[] = [];
    for (let t = change - 2 * H; t <= change + 2 * H; t += 5 * 60_000) {
      const time = t + (t % (15 * 60_000) ? 2000 : 7000);
      lo.push({ time, value: 100 + Math.max(0, kwh(time)) });
      hi.push({ time, value: 200 + Math.min(0, kwh(time)) });
    }
    for (const [size, use] of [["hour", 0.6], ["15m", 0.15]] as const) {
      for (const [readings, before] of [[hi, true], [lo, false]] as const) {
        for (const bar of meterBars(readings, size, ZONE, change - H, change + H)) {
          expect(Math.abs(bar.value - (bar.start < change === before ? use : 0))).toBeLessThan(0.0021);
        }
      }
    }
  });

  it("draws quarters only for a meter that is read often enough", () => {
    expect(fitsQuarters(every10min(NOW - D, NOW, () => 1))).toBe(true);
    expect(fitsQuarters([0, 1, 2, 3].map(h => ({ time: NOW + h * H, value: h })))).toBe(false);
  });

  describe("a meter with missing readings", () => {
    const day = periodAt("day", NOW, ZONE);
    const M = 60_000;
    // 0.6 kWh per hour, a reading every 10 minutes.
    const steady = (from: number, to: number) => every10min(from, to, t => 100 + ((t - day.start) / H) * 0.6);
    const total = (bars: { value: number }[]) => bars.reduce((sum, b) => sum + b.value, 0);

    it("spreads the use over the gap instead of a peak after it", () => {
      const readings = [...steady(day.start - H, day.start + 3 * H), ...steady(day.start + 7 * H, day.start + 9 * H)];
      const bars = meterBars(readings, "hour", ZONE, day.start, day.start + 9 * H);
      expect(bars).toHaveLength(9);
      for (const b of bars) expect(b.value).toBeLessThan(0.75);
      expect(bars.map(b => !!b.gap)).toEqual([false, false, false, true, true, true, true, false, false]);
      // From the reading at the start of the day.
      expect(total(bars)).toBeCloseTo(readings[readings.length - 1].value - 100, 4);
    });

    it("leaves one missed reading alone", () => {
      const readings = steady(day.start, day.start + 4 * H).filter((_, i) => i !== 8);
      expect(meterBars(readings, "hour", ZONE, day.start, day.start + 4 * H).some(b => b.gap)).toBe(false);
    });

    it("counts only the share within the period when a gap runs over its start", () => {
      const readings = completeMeter(steady(day.start + 6 * H, day.start + 8 * H), { time: day.start - 48 * H, value: 100 - 28.8 }, undefined, day.end);
      const bars = meterBars(readings, "hour", ZONE, day.start, day.end);
      expect(total(bars)).toBeCloseTo(0.6 * ((readings[readings.length - 1].time - day.start) / H), 3);
      expect(bars[0].gap).toEqual({ start: day.start - 48 * H, end: day.start + 6 * H });
    });

    it("counts only the share within the period when a gap runs over its end", () => {
      const received = steady(day.start - 10 * M, day.start + 6 * H);
      expect(endsInGap(received, day.end)).toBe(true);
      const after = { time: day.end + 24 * H, value: 100 + 0.6 * ((day.end + 24 * H - day.start) / H) };
      const bars = meterBars(completeMeter(received, undefined, after, day.end), "day", ZONE, day.start, day.end);
      expect(bars).toHaveLength(1);
      expect(bars[0].value).toBeCloseTo(0.6 * ((day.end - day.start) / H), 2);
      expect(bars[0].gap).toEqual({ start: received[received.length - 1].time, end: after.time });
    });

    it("needs nothing extra for a complete day, and shows no use when the meter was replaced in the gap", () => {
      expect(endsInGap(steady(day.start, day.end), day.end)).toBe(false);
      const readings = [...steady(day.start, day.start + 2 * H), { time: day.start + 6 * H, value: 5 }, { time: day.start + 6 * H + 10 * M, value: 5.1 }];
      expect(meterBars(readings, "hour", ZONE, day.start, day.end).map(b => b.value).slice(2)).toEqual([0]);
    });
  });

  it("joins equal states into one band", () => {
    const t0 = Date.UTC(2026, 11, 12, 0);
    const bands = timelineBands(
      [
        { time: t0, value: "true" },
        { time: t0 + H, value: "true" },
        { time: t0 + 2 * H, value: "false" },
      ],
      H
    );
    expect(bands).toEqual([
      { start: t0, end: t0 + 2 * H, value: "true" },
      { start: t0 + 2 * H, end: t0 + 2 * H, value: "false" },
    ]);
  });
});

const theme = {
  text: "#000000",
  textMuted: "#555555",
  grid: "#dddddd",
  surface: "#ffffff",
  series: ["#1D4FE0", "#f47230"],
  tooltipBackground: "#ffffff",
  tooltipBorder: "#cccccc",
};
const layoutBase: Omit<ChartInput, "kind" | "series" | "unit"> = {
  view: periodAt("24h", NOW, ZONE),
  zone: ZONE,
  locale: "nl",
  now: NOW,
  width: 340,
  height: 220,
  theme,
  formatNumber: (v, d) => v.toFixed(d).replace(".", ","),
  words: { pending: "nog niet ontvangen", total: "Totaal", noData: "Geen gegevens" },
};

describe("layout", () => {
  const base = layoutBase;

  it("draws a line with its unit and marks what is not uploaded yet", () => {
    const view = base.view;
    const readings = [];
    for (let t = view.start; t < NOW - 3 * H; t += 600_000) readings.push({ time: t, value: 20 + Math.sin(t / 7e6) });
    const model = layoutChart({ ...base, kind: "line", unit: "°C", series: [{ key: "t", label: "T", readings }] });
    const texts = model.prims.filter(p => p.t === "text").map(p => (p as { text: string }).text);
    expect(texts).toContain("°C");
    expect(texts).toContain("nog niet ontvangen");
    expect(model.bucket).toBe("raw");
    expect(model.empty).toBe(false);
    // Every label inside the chart.
    for (const p of model.prims) if (p.t === "text") expect(p.x).toBeLessThanOrEqual(base.width);
  });

  it("keeps the colour of a category value in every period, and tells the legend what is in view", () => {
    const draw = (values: string[]) =>
      layoutChart({
        ...base,
        kind: "timeline",
        unit: "",
        words: { ...base.words, states: { "0": "Nog onbekend", "1": "Oplaadbaar", "2": "Alkaline" } },
        stateOrder: ["0", "1", "2"],
        series: [{ key: "c", label: "Cellen", readings: values.map((value, i) => ({ time: base.view.start + i * H, value })) as never }],
      });
    const alkaline = { value: "2", label: "Alkaline", color: theme.series[1] };
    expect(draw(["2", "2"]).states).toEqual([alkaline]);
    expect(draw(["2", "1", "0"]).states).toEqual([
      { value: "0", label: "Nog onbekend", color: theme.grid },
      { value: "1", label: "Oplaadbaar", color: theme.series[0] },
      alkaline,
    ]);
  });

  it("shows a label as it is, also a value the catalog does not know", () => {
    const readings = ["NiMH", "9"].map((value, i) => ({ time: base.view.start + i * H, value }));
    const model = layoutChart({ ...base, kind: "timeline", unit: "", series: [{ key: "c", label: "C", readings: readings as never }] });
    expect(model.states?.map(s => s.label)).toEqual(["NiMH", "9"]);
  });

  it("stacks tariffs and totals them in the tooltip", () => {
    const week = periodAt("week", NOW, ZONE);
    const lo = [];
    const hi = [];
    for (let t = week.start - H; t < NOW; t += H) {
      lo.push({ time: t, value: (t - week.start) / H / 10 });
      hi.push({ time: t, value: (t - week.start) / H / 20 });
    }
    const model = layoutChart({
      ...base,
      view: week,
      kind: "bars",
      unit: "kWh",
      series: [
        { key: "lo", label: "Dal", readings: lo },
        { key: "hi", label: "Normaal", readings: hi },
      ],
      selected: NOW - D, // Friday 11 December
    });
    expect(model.bucket).toBe("day");
    const texts = model.prims.filter(p => p.t === "text").map(p => (p as { text: string }).text);
    expect(texts).toContain("Dal: 2,4 kWh");
    expect(texts).toContain("Totaal: 3,6 kWh");
  });

  it("draws bars per quarter when zoomed in, and says so before", () => {
    const readings: { time: number; value: number }[] = [];
    for (let t = base.view.start - H; t < NOW; t += 300_000) readings.push({ time: t, value: (t - base.view.start) / H });
    const draw = (view: { start: number; end: number }, every = 1) =>
      layoutChart({ ...base, view, kind: "bars", unit: "kWh", series: [{ key: "u", label: "Verbruik", readings: readings.filter((_, i) => i % every === 0) }] });
    const zoomed = { start: base.view.start, end: base.view.start + 6 * H };
    expect(draw(base.view)).toMatchObject({ bucket: "hour", quarters: true });
    expect(draw(zoomed)).toMatchObject({ bucket: "15m", quarters: false });
    expect(draw(zoomed).prims.filter(p => p.t === "path" && p.fill === theme.series[0])).toHaveLength(24);
    // A meter that is read once an hour stays at bars per hour.
    expect(draw(zoomed, 12)).toMatchObject({ bucket: "hour", quarters: false });
  });

  it("draws a returned meter below the zero line, with positive labels and a net total", () => {
    const week = periodAt("week", NOW, ZONE);
    const use = [];
    const ret = [];
    for (let t = week.start - H; t < NOW; t += H) {
      use.push({ time: t, value: (t - week.start) / H / 10 });
      ret.push({ time: t, value: (t - week.start) / H / 40 });
    }
    const model = layoutChart({
      ...base,
      view: week,
      kind: "bars",
      unit: "kWh",
      words: { ...base.words, net: "Netto" },
      series: [
        { key: "use", label: "Verbruik", readings: use },
        { key: "ret", label: "Teruglevering", readings: ret, below: true },
      ],
      selected: NOW - D,
    });
    expect(model.yDomain.min).toBeLessThan(0);
    const zoomedValues = layoutChart({
      ...base,
      view: week,
      kind: "bars",
      unit: "kWh",
      yView: { min: -0.5, max: 2 },
      series: [{ key: "use", label: "Verbruik", readings: use }],
    });
    expect(zoomedValues.yDomain).toEqual({ min: -0.5, max: 2 });
    const texts = model.prims.filter(p => p.t === "text").map(p => (p as { text: string }).text);
    expect(texts.some(t => t.startsWith("-"))).toBe(false);
    expect(texts).toContain("Teruglevering: 0,6 kWh");
    expect(texts).toContain("Netto: 1,8 kWh");
  });

  it("moves bars up and down with the value window, and marks the zero line once it leaves the bottom", () => {
    const view = periodAt("24h", NOW, ZONE);
    const readings: { time: number; value: number }[] = [];
    for (let t = view.start; t < NOW; t += 600_000) readings.push({ time: t, value: 100 + (t - view.start) / 3600_000 });
    const draw = (yView?: { min: number; max: number }) =>
      layoutChart({ ...base, kind: "bars", unit: "kWh", yView, series: [{ key: "u", label: "Verbruik", readings }] });
    const zeroLines = (m: ReturnType<typeof draw>) =>
      m.prims.filter(p => p.t === "line" && p.stroke === base.theme.textMuted && p.y1 === p.y2 && p.clip);
    expect(zeroLines(draw())).toHaveLength(0);
    const moved = draw({ min: -1, max: 1 });
    expect(moved.yDomain).toEqual({ min: -1, max: 1 });
    expect(zeroLines(moved)).toHaveLength(1);
  });

  it("leaves out a hidden series but keeps the colours of the others", () => {
    const view = periodAt("24h", NOW, ZONE);
    const a = [];
    for (let t = view.start; t < NOW; t += 600_000) a.push({ time: t, value: 20 });
    const model = layoutChart({
      ...base,
      kind: "line",
      unit: "°C",
      series: [
        { key: "a", label: "A", readings: a, hidden: true },
        { key: "b", label: "B", readings: a.map(r => ({ ...r, value: 18 })) },
      ],
    });
    const strokes = model.prims.filter(p => p.t === "path" && p.width === 2).map(p => (p as { stroke?: string }).stroke);
    expect(strokes).toEqual([base.theme.series[1]]);
  });
});

describe("charts.json, devices together, server aggregates", () => {
  const remote = {
    properties: [
      { match: "temp_supply__degC", level: "main" as const, names: { "nl-NL": "Aanvoer" } },
      { match: "co2__ppm", level: "diagnostic" as const },
      { match: "bad(", level: "main" as const },
    ],
    charts: { water: { "nl-NL": "Water" } },
  };

  it("puts a device type's charts.json before the built-in catalog and skips invalid patterns", () => {
    const catalog = mergeCatalogs([remote]);
    expect(catalogOf("temp_supply__degC", catalog)).toMatchObject({ level: "main", names: { "nl-NL": "Aanvoer" } });
    expect(catalogOf("co2__ppm", catalog).level).toBe("diagnostic"); // overrides the built-in main
    expect(catalogOf("g_use_cum__m3", catalog).level).toBe("main"); // built-in still applies
    expect(catalogOf("temp_supply_x__degC", catalog).level).toBe("more"); // whole names only
    expect(chartTitles([undefined, remote])).toEqual({ water: { "nl-NL": "Water" } });
  });

  it("shows a property of several devices as one chart with a series per device", () => {
    const groups = groupAcrossSources([
      { name: "lrm-1", label: "Woonkamer", properties: ["temp_in__degC", "co2__ppm"] },
      { name: "lrm-2", label: "Slaapkamer", properties: ["temp_in__degC"] },
      { name: "p1", label: "Meter", properties: ["g_use_cum__m3"] },
    ]);
    const temp = groups.find(g => g.members.some(m => m.property === "temp_in__degC"));
    expect(temp?.members.map(m => m.source)).toEqual(["lrm-1", "lrm-2"]);
    expect(groups.find(g => g.key === "g_use_cum__m3")?.members.map(m => m.sourceLabel)).toEqual(["Meter"]);
  });

  it("asks the server for hourly or daily means only for long periods", () => {
    expect(serverAggregate("line", 1 * D)).toBeUndefined();
    expect(serverAggregate("line", 7 * D)).toBe("hour");
    expect(serverAggregate("bars", 365 * D)).toBe("day");
    expect(serverAggregate("timeline", 365 * D)).toBeUndefined();
  });

  it("reads server buckets as means with their spread, and meters as their first and last value", () => {
    const data = {
      aggregated: true as const,
      buckets: [
        { time: 3600, n: 6, mean: 0.5, min: 0.4, max: 0.6, last: "0.55", last_time: 7000 },
        { time: 0, n: 6, mean: 0.45, min: 0.4, max: 0.5, last: "0.5", last_time: 3500 },
      ],
    };
    const line = toReadings(data, "line", 100, "hour");
    expect(line.resolution).toBe("hour");
    expect(line.readings[0]).toEqual({ time: 0, value: 45, min: 40, max: 50, n: 6, last: 3_500_000 });
    const bars = toReadings(data, "bars", 1, "hour");
    expect(bars.readings.map(r => r.value)).toEqual([0.4, 0.5, 0.4, 0.55]);
    // An older server answers with the measurements themselves.
    const raw = toReadings({ aggregated: false, measurements: [{ time: 10, value: "21,5" }] }, "line", 1, "hour");
    expect(raw).toEqual({ readings: [{ time: 10000, value: 21.5 }] });
  });

  it("keeps the tariffs apart per hour in a week too, where the server sends hours", () => {
    // Read at hh:00:07, hh:05:02, ... hh:55:02; off-peak from 23:00 to 7:00 (22 to 6 UTC), 0.6 kWh per hour.
    const start = Date.UTC(2026, 11, 10, 12) / 1000;
    const isLow = (hour: number) => hour >= 22 || hour < 6;
    const buckets = (low: boolean) => {
      let kwh = 100;
      return [...Array(48).keys()].map(i => {
        const time = start + i * 3600;
        const min = kwh;
        const on = isLow(new Date(time * 1000).getUTCHours()) === low;
        if (on) kwh += 0.6;
        const last = on ? min + 0.55 : min;
        return { time, n: 12, mean: (min + last) / 2, min, max: last, last: String(last), last_time: time + 3302 };
      });
    };
    for (const low of [true, false]) {
      const { readings } = toReadings({ aggregated: true, buckets: buckets(low) }, "bars", 1, "hour");
      const bars = meterBars(readings as { time: number; value: number }[], "hour", ZONE, (start + 3600) * 1000, (start + 47 * 3600) * 1000);
      expect(bars).toHaveLength(46);
      expect(bars.some(b => b.gap)).toBe(false);
      for (const b of bars) expect(b.value).toBeCloseTo(isLow(new Date(b.start).getUTCHours()) === low ? 0.6 : 0, 5);
    }
  });

  it("never shows finer buckets than the server sent, and weighs means by their count", () => {
    const day = periodAt("24h", NOW, ZONE);
    const readings = [];
    for (let t = day.start; t < NOW - 3 * H; t += H) readings.push({ time: t, value: 20, min: 19, max: 22, n: 6 });
    const model = layoutChart({
      ...layoutBase,
      kind: "line",
      unit: "°C",
      series: [{ key: "t", label: "T", readings, resolution: "hour" }],
    });
    expect(model.bucket).toBe("hour");
    expect(model.yDomain.min).toBeLessThanOrEqual(19);
    expect(model.yDomain.max).toBeGreaterThanOrEqual(22);
    const points = linePoints(
      [
        { time: day.start, value: 10, n: 1 },
        { time: day.start + 60_000, value: 20, n: 3 },
      ],
      "hour",
      ZONE
    );
    expect(points[0].mean).toBe(17.5);
  });

  it("draws the previous period beside the current bars, faded, with its total in the tooltip", () => {
    const week = periodAt("week", NOW, ZONE);
    const now = [];
    const before = [];
    for (let t = week.start - H; t < NOW; t += H) {
      now.push({ time: t, value: (t - week.start) / H / 10 });
      before.push({ time: t, value: (t - week.start) / H / 20 });
    }
    const model = layoutChart({
      ...layoutBase,
      view: week,
      kind: "bars",
      unit: "kWh",
      words: { ...layoutBase.words, previous: "vorige periode" },
      series: [
        { key: "a", label: "Gas", readings: now },
        { key: "b", label: "Gas (vorige periode)", readings: before, previous: true, color: 0 },
      ],
      selected: NOW - D,
    });
    const faded = model.prims.filter(p => p.t === "path" && (p as { opacity?: number }).opacity === 0.35);
    expect(faded.length).toBeGreaterThan(0);
    const texts = model.prims.filter(p => p.t === "text").map(p => (p as { text: string }).text);
    expect(texts).toContain("vorige periode: 1,2 kWh");
  });
});
