/**
 * Renders the charts of src/lib/charts with made-up data to one HTML page (light and dark side by side), to
 * check the look on a computer without a phone. The shapes are the same ones the app draws with
 * react-native-svg. Run from apps/expo:
 *
 *   npx ts-node --transpile-only -O '{"module":"commonjs"}' scripts/chart-preview.ts <out.html>
 */
import { writeFileSync } from "fs";

import brand from "../brand.json";
import { chartFor } from "../src/lib/charts/kinds";
import { ChartInput, ChartTheme, Prim, layoutChart } from "../src/lib/charts/layout";
import { Period, periodAt, periodLabel, shiftPeriod } from "../src/lib/charts/periods";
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

type Scenario = { title: string; property: string; series: { label: string; property?: string; readings: { time: number; value: number | string }[] }[]; period: Period; selected?: number; zoom?: { start: number; end: number } };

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
  { title: "Elektriciteit – week, vinger op donderdag", property: "e_use_lo_cum__kWh", period: week, selected: NOW - 24 * H, series: [{ label: "Dal", readings: meterLo }, { label: "Piek", readings: meterHi }] },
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

function card(s: Scenario, mode: "light" | "dark", theme: ChartTheme, n: number) {
  const chart = chartFor(s.property);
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
    words: { pending: "nog niet ontvangen", total: "Totaal", noData: "Geen gegevens", states: { true: "aan", false: "uit" } },
  };
  const model = layoutChart(input);
  const colors = brand[mode];
  const legend =
    s.series.length > 1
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
