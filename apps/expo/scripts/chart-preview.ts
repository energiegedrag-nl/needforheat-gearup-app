/**
 * Renders the charts of src/lib/charts with made-up data to one HTML page (light and dark side by side), to
 * check the look on a computer without a phone. The shapes are the same ones the app draws with
 * react-native-svg. Run from apps/expo:
 *
 *   npx ts-node --transpile-only -O '{"module":"commonjs"}' scripts/chart-preview.ts <out.html>
 */
import { writeFileSync } from "fs";

import { DateTime } from "luxon";

import brand from "../brand.json";
import { meterTotal, Reading as BucketReading } from "../src/lib/charts/buckets";
import { RemoteCatalog, mergeCatalogs } from "../src/lib/charts/catalog";
import { chartFor, groupProperties } from "../src/lib/charts/kinds";
import { ChartInput, ChartTheme, Prim, layoutChart } from "../src/lib/charts/layout";
import { CALENDAR_UNITS, Period, ROLLING_UNITS, isRolling, periodAt, periodLabel, shiftPeriod } from "../src/lib/charts/periods";
import { formatNumber } from "../src/lib/units/units";
import { chartTheme } from "../src/lib/charts/theme";

const ZONE = "Europe/Amsterdam";
const H = 3600_000;
const NOW = Date.UTC(2026, 11, 12, 13, 35);
const WIDTH = 340;

type Reading = { time: number; value: number };

function every(step: number, from: number, to: number, f: (t: number) => number): Reading[] {
  const out: Reading[] = [];
  for (let t = from; t < to; t += step) out.push({ time: t, value: f(t) });
  return out;
}

/** Room temperature: heating on in the morning and evening, cooling at night. */
const temperature = (t: number) => {
  const hour = ((t / H + 1) % 24 + 24) % 24;
  const heating = hour >= 6.5 && hour < 22.5 ? 20.5 : 16.5;
  return Math.round((heating + Math.sin(t / 2.1e6) * 0.3 + (hour > 13 && hour < 16 ? 0.8 : 0)) * 10) / 10;
};
const co2 = (t: number) => {
  const hour = ((t / H + 1) % 24 + 24) % 24;
  return Math.round(450 + (hour > 18 || hour < 7 ? 500 : 120) + Math.sin(t / 1.3e6) * 60);
};
const occupancy = (t: number) => {
  const hour = ((t / H + 1) % 24 + 24) % 24;
  return hour > 8 && hour < 17 ? 1 : hour >= 17 && hour < 23 ? 3 : 2;
};

/** A meter that counts up: use depends on the hour (more in the evening). */
function meter(from: number, to: number, perHour: (hour: number) => number, step = 15 * 60_000): Reading[] {
  let value = 12345.678;
  return every(step, from, to, t => {
    const hour = ((t / H + 1) % 24 + 24) % 24;
    value += (perHour(hour) * step) / H;
    return Math.round(value * 1000) / 1000;
  });
}

type Scenario = { title: string; property: string; series: { label: string; property?: string; below?: boolean; hidden?: boolean; previous?: boolean; color?: number; readings: { time: number; value: number | string }[] }[]; period: Period; selected?: number; zoom?: { start: number; end: number } };

const day = periodAt("24h", NOW, ZONE);
const week = periodAt("week", NOW, ZONE);
const today = periodAt("day", NOW, ZONE);
const year = periodAt("year", NOW, ZONE);
const month = periodAt("month", NOW, ZONE);

const uploadedUntil = NOW - 2.6 * H;
const tempReadings = every(10 * 60_000, year.start, uploadedUntil, temperature);
const lo = (h: number) => (h < 7 || h >= 23 ? 0.25 : 0);
const hi = (h: number) => (h >= 7 && h < 23 ? (h > 17 && h < 21 ? 1.1 : 0.35) : 0);
const meterLo = meter(year.start - 2 * H, uploadedUntil, lo);
const meterHi = meter(year.start - 2 * H, uploadedUntil, hi);
const gas = meter(year.start - 2 * H, uploadedUntil, h => (h >= 6 && h < 23 ? 0.18 : 0.05), H);

const scenarios: Scenario[] = [
  {
    title: "Soort AAA-cellen BatteryBASE",
    property: "bbase_cells_type__cat",
    series: [
      {
        label: "Soort AAA-cellen",
        readings: every(H, week.start, NOW, () => 0).map(r => ({ time: r.time, value: r.time < week.start + 60 * H ? "NiMH" : "alkaline" })),
      },
    ],
    period: week,
  },
  { title: "Temperatuur – 24 u (standaard)", property: "temp_in__degC", period: day, series: [{ label: "Temperatuur", readings: tempReadings }] },
  { title: "Temperatuur – 24 u, vinger op de lijn", property: "temp_in__degC", period: day, selected: NOW - 9 * H, series: [{ label: "Temperatuur", readings: tempReadings }] },
  { title: "Temperatuur – week (uurgemiddelde, min–max)", property: "temp_in__degC", period: week, series: [{ label: "Temperatuur", readings: tempReadings }] },
  { title: "Temperatuur – week, vinger op een uur", property: "temp_in__degC", period: week, selected: NOW - 30 * H, series: [{ label: "Temperatuur", readings: tempReadings }] },
  { title: "Temperatuur – jaar (weekgemiddelde)", property: "temp_in__degC", period: year, series: [{ label: "Temperatuur", readings: tempReadings.filter((_, i) => i % 6 === 0) }] },
  { title: "Temperatuur – ingezoomd op 3 uur", property: "temp_in__degC", period: day, zoom: { start: NOW - 7 * H, end: NOW - 4 * H }, series: [{ label: "Temperatuur", readings: tempReadings }] },
  { title: "CO₂ – 24 u", property: "co2__ppm", period: day, series: [{ label: "CO₂", readings: every(5 * 60_000, day.start - H, uploadedUntil, co2) }] },
  { title: "Luchtvochtigheid – 24 u", property: "rel_humidity__0", period: day, series: [{ label: "RV", readings: every(10 * 60_000, day.start - H, uploadedUntil, t => 0.55 + Math.sin(t / 5e6) * 0.06) }] },
  { title: "Aanwezigen – 24 u (trap)", property: "occupancy__p", period: day, series: [{ label: "Aanwezig", readings: every(15 * 60_000, day.start - H, uploadedUntil, occupancy) }] },
  { title: "Elektriciteit – week (dal + piek)", property: "e_use_lo_cum__kWh", period: week, series: [{ label: "Dal", readings: meterLo }, { label: "Piek", readings: meterHi }] },
  { title: "Elektriciteit – week, vinger op vrijdag", property: "e_use_lo_cum__kWh", period: week, selected: NOW - 24 * H, series: [{ label: "Dal", readings: meterLo }, { label: "Piek", readings: meterHi }] },
  { title: "Elektriciteit – vandaag (per uur)", property: "e_use_lo_cum__kWh", period: today, series: [{ label: "Dal", readings: meterLo }, { label: "Piek", readings: meterHi }] },
  { title: "Gas – maand (per dag)", property: "g_use_cum__m3", period: month, series: [{ label: "Gas", readings: gas }] },
  { title: "Gas – jaar (per maand)", property: "g_use_cum__m3", period: year, series: [{ label: "Gas", readings: gas }] },
  { title: "Gas – vorige week", property: "g_use_cum__m3", period: shiftPeriod(week, -1, ZONE), series: [{ label: "Gas", readings: gas }] },
  {
    title: "Tijdlijn – verwarming aan/uit (bool)",
    property: "heating_on__bool",
    period: day,
    selected: NOW - 12 * H,
    series: [{ label: "Verwarming", readings: every(30 * 60_000, day.start - H, uploadedUntil, t => (temperature(t) > 19 ? 1 : 0)).map(r => ({ time: r.time, value: r.value ? "true" : "false" })) }],
  },
  { title: "Geen gegevens", property: "co2__ppm", period: shiftPeriod(day, -400, ZONE), series: [{ label: "CO₂", readings: [] }] },
];

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function svg(prims: Prim[], plot: { x: number; y: number; w: number; h: number }, width: number, height: number, id: string) {
  const out: string[] = [];
  const clipped: string[] = [];
  for (const p of prims) {
    let s = "";
    switch (p.t) {
      case "path":
        s = `<path d="${p.d}" fill="${p.fill ?? "none"}" stroke="${p.stroke ?? "none"}" stroke-width="${p.width ?? 1}" ${p.dash ? `stroke-dasharray="${p.dash}"` : ""} opacity="${p.opacity ?? 1}" stroke-linejoin="round" stroke-linecap="round"/>`;
        break;
      case "rect":
        s = `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.rx ?? 0}" fill="${p.fill}" ${p.stroke ? `stroke="${p.stroke}"` : ""} opacity="${p.opacity ?? 1}"/>`;
        break;
      case "line":
        s = `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${p.stroke}" stroke-width="${p.width ?? 1}" ${p.dash ? `stroke-dasharray="${p.dash}"` : ""} opacity="${p.opacity ?? 1}"/>`;
        break;
      case "circle":
        s = `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="${p.fill}" ${p.stroke ? `stroke="${p.stroke}" stroke-width="${p.width ?? 1}"` : ""}/>`;
        break;
      case "text":
        s = `<text x="${p.x}" y="${p.y}" fill="${p.color}" font-size="${p.size}" font-family="Roboto, sans-serif" text-anchor="${p.anchor ?? "start"}" font-weight="${p.weight ?? "normal"}">${esc(p.text)}</text>`;
        break;
    }
    if ("clip" in p && p.clip) clipped.push(s);
    else out.push(s);
  }
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><clipPath id="${id}"><rect x="${plot.x}" y="${plot.y}" width="${plot.w}" height="${plot.h}"/></clipPath></defs><g clip-path="url(#${id})">${clipped.join("")}</g>${out.join("")}</svg>`;
}

/** As in docs/manuals/charts.json of the living room module. */
const CHARTS_JSON: RemoteCatalog = {
  properties: [
    {
      match: "bbase_cells_type__cat",
      level: "diagnostic",
      values: { NiMH: { "nl-NL": "Oplaadbaar (NiMH)" }, alkaline: { "nl-NL": "Alkaline" } },
    },
  ],
};

function card(s: Scenario, mode: "light" | "dark", theme: ChartTheme, n: number) {
  const chart = groupProperties([s.property], mergeCatalogs([CHARTS_JSON]))[0].members[0];
  const values = chart.values && Object.fromEntries(Object.entries(chart.values).map(([v, names]) => [v.toLowerCase(), names["nl-NL"]]));
  const height = chart.kind === "timeline" ? 30 * s.series.length + 34 : 220;
  const input: ChartInput = {
    kind: chart.kind,
    unit: chart.unit,
    step: chart.step,
    bounds: chart.bounds,
    series: s.series.map((x, i) => ({ key: String(i), label: x.label, readings: (typeof x.readings[0]?.value === "number" ? x.readings.map(r => ({ time: r.time, value: (r.value as number) * chart.factor })) : x.readings) as never })),
    view: s.zoom ?? { start: s.period.start, end: s.period.end },
    zone: ZONE,
    locale: "nl",
    now: NOW,
    width: WIDTH,
    height,
    theme,
    selected: s.selected,
    formatNumber: (v, d) => formatNumber(v, d, "nl"),
    words: { pending: "nog niet ontvangen", total: "Totaal", noData: "Geen gegevens", states: values ?? { true: "aan", false: "uit" } },
    stateOrder: chart.values && Object.keys(chart.values),
  };
  const model = layoutChart(input);
  const colors = brand[mode];
  const legend = model.states
    ? `<div class="legend">${model.states.map(x => `<span><i style="background:${x.color}"></i>${x.label}</span>`).join("")}</div>`
    : s.series.length > 1
      ? `<div class="legend">${s.series.map((x, i) => `<span><i style="background:${theme.series[i]}"></i>${x.label}</span>`).join("")}</div>`
      : "";
  const units = ["24h", "day", "week", "month", "year"].map(u => `<b class="${u === s.period.unit ? "on" : ""}">${{ "24h": "24 u", day: "Dag", week: "Week", month: "Maand", year: "Jaar" }[u]}</b>`).join("");
  return `<div class="card" style="background:${colors.surface};border-color:${colors.border};color:${colors.text}">
  <div class="title">${s.title}</div>
  <div class="seg" style="background:${colors.surfaceAlt}">${units}</div>
  <div class="nav"><span>‹</span><span>${periodLabel(s.period, "nl", ZONE)}</span><span>›</span></div>
  ${model.empty ? `<div class="empty" style="color:${colors.textMuted}">Geen gegevens in deze periode</div>` : svg(model.prims, model.plot, WIDTH, height, `c${mode}${n}`)}
  ${legend}
  <div class="meta" style="color:${colors.textMuted}">bucket: ${model.bucket}</div>
</div>`;
}


/** What a card shows over the chart, as ChartCard does: the bucket in words and the latest value or total. */
const BUCKET_WORDS: Record<string, string> = {
  "line.raw": "",
  "line.5m": "gemiddelde per 5 minuten",
  "line.15m": "gemiddelde per kwartier",
  "line.hour": "uurgemiddelde, band: laagste–hoogste",
  "line.day": "daggemiddelde, band: laagste–hoogste",
  "line.week": "weekgemiddelde, band: laagste–hoogste",
  "bars.hour": "per uur",
  "bars.day": "per dag",
  "bars.week": "per week",
  "bars.month": "per maand",
};

type ScreenCard = { title: string; property: string; series: Scenario["series"]; selected?: number };

function screenCard(c: ScreenCard, period: Period, mode: "light" | "dark", theme: ChartTheme, n: number) {
  const chart = chartFor(c.property);
  const colors = brand[mode];
  const width = 342;
  const height = chart.kind === "timeline" ? 30 * c.series.length + 34 : 220;
  const series = c.series.map((x, i) => ({
    key: String(i),
    label: x.label,
    readings: (typeof x.readings[0]?.value === "number" ? x.readings.map(r => ({ time: r.time, value: (r.value as number) * chart.factor })) : x.readings) as never,
    below: x.below,
    hidden: x.hidden,
    previous: x.previous,
    color: x.color,
  }));
  const model = layoutChart({
    kind: chart.kind,
    unit: chart.unit,
    step: chart.step,
    bounds: chart.bounds,
    series,
    view: { start: period.start, end: period.end },
    zone: ZONE,
    locale: "nl",
    now: NOW,
    width,
    height,
    theme,
    formatNumber: (v, d) => formatNumber(v, d, "nl"),
    words: { pending: "nog niet ontvangen", total: "Totaal", net: "Netto", previous: "vorige periode", noData: "Geen gegevens", states: { true: "ja", false: "nee" } },
    selected: c.selected,
  });
  let headline = "";
  let note = "";
  const totals = c.series.map(x => (chart.kind === "bars" ? meterTotal(x.readings as BucketReading[], ZONE, period.start, period.end) ?? 0 : 0));
  if (chart.kind === "bars") {
    const anyBelow = c.series.some(x => x.below);
    const net = (prev: boolean) => c.series.reduce((sum, x, i) => (x.hidden || !!x.previous !== prev ? sum : sum + (x.below ? -1 : 1) * totals[i]), 0);
    const total = net(false);
    headline = `${formatNumber(total, Math.abs(total) < 10 ? 2 : 1, "nl")} ${chart.unit}`;
    note = anyBelow ? "netto in deze periode" : "totaal in deze periode";
    if (c.series.some(x => x.previous)) note += `<br>vorige periode: ${formatNumber(net(true), 1, "nl")} ${chart.unit}`;
  } else if (c.series.filter(x => !x.previous).length > 1) {
    headline = "";
  } else {
    const last = series[0].readings[(series[0].readings as unknown[]).length - 1] as { time: number; value: number };
    const d = Number.isInteger(last.value) || Math.abs(last.value) >= 100 ? 0 : Math.abs(last.value) >= 10 ? 1 : 2;
    headline = `${formatNumber(last.value, d, "nl")}${chart.unit ? ` ${chart.unit}` : ""}`;
    note = DateTime.fromMillis(last.time, { zone: ZONE }).setLocale("nl").toFormat("ccc HH:mm");
  }
  const legend =
    c.series.length > 1
      ? `<div class="legend">${c.series
          .map((x, i) => {
            if (x.previous) return "";
            const last = series[i].readings[(series[i].readings as unknown[]).length - 1] as { value: number } | undefined;
            const value =
              chart.kind === "bars"
                ? `${formatNumber(totals[i], totals[i] < 10 ? 2 : 1, "nl")} ${chart.unit}`
                : last
                  ? `${formatNumber(last.value, Math.abs(last.value) >= 100 ? 0 : Math.abs(last.value) >= 10 ? 1 : 2, "nl")} ${chart.unit}`
                  : "";
            const col = theme.series[(x.color ?? i) % theme.series.length];
            const dot = x.hidden ? `border:2px solid ${col};width:6px;height:6px` : `background:${col}`;
            return `<span style="${x.hidden ? "opacity:.45;text-decoration:line-through" : ""}"><i style="${dot}"></i>${x.label} <em style="color:${colors.textMuted}">${value}</em></span>`;
          })
          .join("")}${c.series.some(x => x.previous) ? `<span style="color:${colors.textMuted}"><i style="background:none;border-top:2px dashed ${colors.textMuted};border-radius:0;height:0;width:16px;vertical-align:middle"></i>vorige periode</span>` : ""}</div>`
      : "";
  return `<div class="scard" style="background:${colors.surface};border-color:${colors.border};color:${colors.text}">
  <div class="shead"><div><div class="stitle">${c.title}</div><div class="smuted" style="color:${colors.textMuted}">${BUCKET_WORDS[`${chart.kind}.${model.bucket}`] ?? ""}</div></div>
  <div class="sright"><div class="sval">${headline}</div><div class="smuted" style="color:${colors.textMuted}">${note}</div></div></div>
  ${svg(model.prims, model.plot, width, height, `s${mode}${n}${period.unit}`)}
  ${legend}
</div>`;
}

function phone(
  title: string,
  device: string,
  period: Period,
  cards: ScreenCard[],
  mode: "light" | "dark",
  folds: { label: string; count: number; cards?: ScreenCard[] }[] = [],
  chips: [string, boolean][] = []
) {
  const colors = brand[mode];
  const theme = chartTheme(brand[mode], mode);
  const rolling = isRolling(period.unit);
  const names: Record<string, string> = { "24h": "24 uur", "7d": "7 dagen", "30d": "30 dagen", "12m": "12 mnd", day: "Dag", week: "Week", month: "Maand", year: "Jaar" };
  const units = (rolling ? ROLLING_UNITS : CALENDAR_UNITS)
    .map(u => `<b style="${u === period.unit ? `background:${colors.primary};color:#fff` : `color:${colors.text}`}">${names[u]}</b>`)
    .join("");
  const modes = [
    ["Tot nu", rolling],
    ["Kalender", !rolling],
  ]
    .map(([label, on]) => `<b style="${on ? `border-color:${colors.tint};color:${colors.tint};background:${colors.surfaceAlt};font-weight:bold` : `border-color:${colors.border};color:${colors.textMuted}`}">${label}</b>`)
    .join("");
  const current = {
    "24h": "Afgelopen 24 uur",
    "7d": "Afgelopen 7 dagen",
    "30d": "Afgelopen 30 dagen",
    "12m": "Afgelopen 12 maanden",
    day: "Vandaag",
    week: "Deze week",
    month: "Deze maand",
    year: "Dit jaar",
  }[period.unit];
  const foldHtml = folds
    .map(
      (f, k) => `<div class="fold" style="border-color:${colors.border}"><b>${f.label} (${f.count})</b><span style="color:${colors.tint}">${f.cards ? "⌃" : "⌄"}</span></div>
  ${(f.cards ?? []).map((c, i) => screenCard(c, period, mode, theme, 100 + 10 * k + i)).join("")}`
    )
    .join("");
  return `<div class="phone" style="background:${colors.background};color:${colors.text}">
  <div class="sbar" style="background:${colors.surface};border-color:${colors.border}"><span>${title}</span></div>
  <div class="pad">
  <div class="drop" style="background:${colors.surface};border-color:${colors.border}"><span>${device}</span><span style="color:${colors.grey2}">⌄</span></div>
  <div class="modes">${modes}</div>
  <div class="segs" style="background:${colors.surfaceAlt}">${units}</div>
  <div class="pnav"><span style="color:${colors.tint}">‹</span><div><div class="pcur">${current}</div><div class="smuted" style="color:${colors.textMuted}">${periodLabel(period, "nl", ZONE)}</div></div><span></span></div>
  ${chips.length ? `<div class="modes" style="margin:0 0 12px">${chips.map(([label, on]) => `<b style="${on ? `border-color:${colors.tint};color:${colors.tint};background:${colors.surfaceAlt};font-weight:bold` : `border-color:${colors.border};color:${colors.textMuted}`}">${on ? "✓" : "+"} ${label}</b>`).join("")}</div>` : ""}
  ${cards.map((c, i) => screenCard(c, period, mode, theme, i)).join("")}
  ${foldHtml}
  </div></div>`;
}

const lrmCards: ScreenCard[] = [
  { title: "Temperatuur", property: "temp_in__degC", series: [{ label: "Temperatuur", readings: tempReadings }] },
  { title: "CO₂-concentratie", property: "co2__ppm", series: [{ label: "CO₂", readings: every(5 * 60_000, day.start - 30 * H, uploadedUntil, co2) }] },
  { title: "Relatieve luchtvochtigheid", property: "rel_humidity__0", series: [{ label: "RV", readings: every(10 * 60_000, day.start - 30 * H, uploadedUntil, t => 0.55 + Math.sin(t / 5e6) * 0.06) }] },
  { title: "Aantal personen aanwezig", property: "occupancy__p", series: [{ label: "Aanwezig", readings: every(15 * 60_000, day.start - 30 * H, uploadedUntil, occupancy) }] },
];
/** Solar panels: a little return around noon, more in summer. */
const sun = (season: number) => (h: number) => (h >= 10 && h < 15 ? 0.9 * season : 0);
const retLo = meter(year.start - 2 * H, uploadedUntil, () => 0);
const retHi = meter(year.start - 2 * H, uploadedUntil, sun(0.6));
const p1Cards: ScreenCard[] = [
  {
    title: "Elektriciteit",
    property: "e_use_lo_cum__kWh",
    series: [
      { label: "Verbruik dal", readings: meterLo },
      { label: "Verbruik piek", readings: meterHi },
      { label: "Teruglevering dal", readings: retLo, below: true },
      { label: "Teruglevering piek", readings: retHi, below: true },
    ],
  },
  { title: "Gasverbruik", property: "g_use_cum__m3", series: [{ label: "Gas", readings: gas }] },
];
const battery = (t: number) => 3.9 + Math.sin(t / 3e7) * 0.15 - ((t / H) % 36) / 400;
const diagCards: ScreenCard[] = [
  {
    title: "Spanning",
    property: "battery_voltage__V",
    series: [
      { label: "Batterijspanning", readings: every(10 * 60_000, day.start - 30 * H, uploadedUntil, battery) },
      { label: "Spanning AAA-cellen BatteryBASE", readings: every(10 * 60_000, day.start - 30 * H, uploadedUntil, t => 4.02 - Math.sin(t / 9e6) * 0.03) },
    ],
  },
];
const week7 = periodAt("7d", NOW, ZONE);
const days30 = periodAt("30d", NOW, ZONE);
const shift30 = days30.start - shiftPeriod(days30, -1, ZONE).start;
const later = (readings: Reading[], by: number) => readings.map(r => ({ ...r, time: r.time + by }));
/** A bedroom: cooler, heated only in the morning. */
const bedroom = (t: number) => {
  const hour = ((t / H + 1) % 24 + 24) % 24;
  return Math.round(((hour >= 6.5 && hour < 8.5 ? 19 : 15.5) + Math.sin(t / 2.6e6) * 0.3) * 10) / 10;
};
const yesterday = (f: (t: number) => number) => later(every(10 * 60_000, day.start - 25 * H, uploadedUntil - 24 * H, f), 24 * H);
const compareCards: ScreenCard[] = [
  {
    title: "Temperatuur",
    property: "temp_in__degC",
    series: [
      { label: "Woonkamermodule 1", readings: tempReadings },
      { label: "Woonkamermodule 2", readings: every(10 * 60_000, day.start - 2 * H, uploadedUntil, bedroom) },
    ],
  },
  {
    title: "CO₂-concentratie",
    property: "co2__ppm",
    series: [
      { label: "Woonkamermodule 1", readings: every(10 * 60_000, day.start - 2 * H, uploadedUntil, co2) },
      { label: "Woonkamermodule 2", readings: every(10 * 60_000, day.start - 2 * H, uploadedUntil, t => co2(t + 5 * H) - 80) },
    ],
  },
];
const previousCards: ScreenCard[] = [
  {
    title: "Temperatuur",
    property: "temp_in__degC",
    series: [
      { label: "Temperatuur", readings: tempReadings },
      { label: "Temperatuur (vorige periode)", readings: yesterday(t => temperature(t) - 0.6), previous: true, color: 0 },
    ],
  },
];
const gasBefore = later(meter(year.start - 2 * H, uploadedUntil, h => (h >= 6 && h < 23 ? 0.15 : 0.04), H), 0);
const previousBars: ScreenCard[] = [
  {
    title: "Gasverbruik",
    property: "g_use_cum__m3",
    series: [
      { label: "Gas", readings: gas },
      { label: "Gas (vorige periode)", readings: later(gasBefore.filter(r => r.time < days30.start), shift30), previous: true, color: 0 },
    ],
    selected: NOW - 3 * 24 * H,
  },
];
const screens = (["light", "dark"] as const)
  .map(
    mode =>
      phone("Metingen", "Alle apparaten samen", day, compareCards, mode, [], [["Vorige periode", false], ["Alle apparaten", true]]) +
      phone("Metingen", "Woonkamermodule", day, previousCards, mode, [], [["Vorige periode", true], ["Alle apparaten", false]]) +
      phone("Metingen", "Slimme meter (P1)", days30, previousBars, mode, [], [["Vorige periode", true], ["Alle apparaten", false]])
  )
  .join("");
writeFileSync(
  (process.argv[2] ?? "chart-preview.html").replace(/\.html$/, "-screens.html"),
  `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;display:flex;gap:16px;padding:16px;background:#888;font-family:Roboto,Arial,sans-serif;align-items:flex-start}
.phone{width:390px;border-radius:28px;overflow:hidden;padding-bottom:12px}
.sbar{height:52px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:18px;border-bottom:1px solid}
.pad{padding:12px}
.drop{border:1px solid;border-radius:14px;padding:12px 16px;display:flex;justify-content:space-between;font-size:16px}
.segs{display:flex;border-radius:12px;padding:3px;margin-top:8px}
.segs b{flex:1;text-align:center;font-size:13px;font-weight:500;padding:7px 0;border-radius:9px}
.pnav{display:flex;justify-content:space-between;align-items:center;margin:10px 4px 12px;font-size:24px}
.pnav>div{text-align:center}
.pcur{font-size:15px;font-weight:bold}
.scard{border:1px solid;border-radius:20px;padding:16px 8px;margin-bottom:16px}
.shead{display:flex;justify-content:space-between;gap:8px;padding:0 4px 8px}
.stitle{font-weight:bold;font-size:16px}
.sright{text-align:right}
.sval{font-weight:bold;font-size:17px}
.smuted{font-size:12px}
.legend{display:flex;flex-wrap:wrap;gap:6px 14px;margin:4px 4px 0;font-size:12px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:5px;margin-right:6px}
.legend em{font-style:normal}
.modes{display:flex;justify-content:center;gap:4px;margin-top:12px}
.modes b{font-size:12px;font-weight:normal;padding:4px 12px;border:1px solid;border-radius:14px}
.fold{display:flex;justify-content:space-between;align-items:center;border-top:1px solid;padding:12px 4px;margin-bottom:8px;font-size:15px}
.fold span{font-size:18px}
</style></head><body>${screens}</body></html>`
);

const out = process.argv[2] ?? "chart-preview.html";
const columns = (["light", "dark"] as const).map(mode => {
  const theme = chartTheme(brand[mode], mode);
  return `<div class="col" style="background:${brand[mode].background}"><h2 style="color:${brand[mode].text}">${mode}</h2>${scenarios.map((s, i) => card(s, mode, theme, i)).join("")}</div>`;
});
writeFileSync(
  out,
  `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Chart preview</title><style>
body{margin:0;font-family:Roboto,Arial,sans-serif;display:flex}
.col{padding:16px;flex:1}
.card{border:1px solid;border-radius:20px;padding:14px 8px;margin:0 0 14px;width:${WIDTH + 16}px}
.title{font-weight:bold;margin:0 8px 8px}
.seg{display:flex;border-radius:10px;padding:3px;margin:0 8px 6px}
.seg b{flex:1;text-align:center;font-size:12px;font-weight:500;padding:5px 0;border-radius:8px;opacity:.75}
.seg b.on{background:${brand.light.primary};color:#fff;opacity:1}
.nav{display:flex;justify-content:space-between;margin:2px 8px 4px;font-size:14px}
.legend{display:flex;gap:14px;margin:4px 8px 0;font-size:12px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:5px;margin-right:5px}
.meta{font-size:10px;margin:4px 8px 0}
.empty{height:200px;display:flex;align-items:center;justify-content:center}
</style></head><body>${columns.join("")}</body></html>`
);
console.log(`wrote ${out}`);
