/**
 * Which chart fits a property, from its physiquant__unit name alone, so that a new property of a new device
 * type gets a sensible chart without a change to the app.
 *
 * The kinds follow Home Assistant (https://www.home-assistant.io, Apache-2.0), which picks the chart from the
 * kind of data rather than from the entity:
 * - a measurement (temperature, CO₂, power) is a line, as in HA's history graph; aggregated to a mean with a
 *   min–max band when there are many points, as in HA's statistics graph;
 * - a cumulative reading (a meter, `_cum` in the name, HA's `total_increasing`) is shown as bars of the change
 *   per hour, day or month, as in HA's energy dashboard; tariffs (`_lo`, `_hi`) are stacked in one bar;
 * - a state (yes/no, a category or text) is a timeline of coloured bands, as in HA's history panel.
 */
import { parseUnit, splitPropertyName } from "../units/units";

export type ChartKind = "line" | "bars" | "timeline";

export type PropertyChart = {
  /** The property name, as uploaded. */
  property: string;
  kind: ChartKind;
  /** The unit a person reads (°C, kWh, %), empty when there is none. */
  unit: string;
  /** Multiply uploaded values by this for display (fractions `__0` are shown as percentages). */
  factor: number;
  /** Properties with the same group are shown together: stacked tariffs, or lines of the same unit. */
  group: string;
  /** Draw as steps (a count of persons changes in steps, it does not glide). */
  step: boolean;
  /** Values can not go below 0 or above 100 % (the y axis stays inside). */
  bounds?: [number | undefined, number | undefined];
};

/** Settings and diagnostics that tell a participant nothing over time; not offered as a chart. */
const NOT_CHARTED = [
  /^booted_fw/,
  /^heartbeat/,
  /^batteryVoltage$/,
  /_interval__s$/,
  /^upload_offset__s$/,
  /^rtc_alarm_in__s$/,
  /^dsmr_version__/,
  /^meter_code__/,
  /^detectBaudrate__/,
  /^device_timezone__/,
];

/** Units that count whole things and change in steps. */
const STEP_UNITS = ["p"];

/** Whether a property is worth a chart for a participant. */
export function isCharted(property: string): boolean {
  return !NOT_CHARTED.some(re => re.test(property));
}

/** The group of a property: its name without tariff tokens (`lo`, `hi`), with its unit. */
export function groupOf(property: string): string {
  const { name, suffix } = splitPropertyName(property);
  const tokens = name.split("_").filter(t => t !== "lo" && t !== "hi");
  return suffix ? `${tokens.join("_")}__${suffix}` : tokens.join("_");
}

/** The tariff of a property: "lo" (off-peak), "hi" (peak) or undefined. */
export function tariffOf(property: string): "lo" | "hi" | undefined {
  const tokens = splitPropertyName(property).name.split("_");
  if (tokens.includes("lo")) return "lo";
  if (tokens.includes("hi")) return "hi";
  return undefined;
}

/** The chart for a property. */
export function chartFor(property: string): PropertyChart {
  const { name, suffix } = splitPropertyName(property);
  const unit = parseUnit(suffix);
  const base = { property, group: groupOf(property), step: false, factor: 1 };

  if (unit.kind === "text" || unit.kind === "bool") {
    return { ...base, kind: "timeline", unit: "" };
  }
  if (unit.kind === "percentage") {
    return { ...base, kind: "line", unit: "%", factor: 100, bounds: [0, 100] };
  }
  const cumulative = name.split("_").includes("cum");
  if (cumulative) {
    return { ...base, kind: "bars", unit: unit.symbol, bounds: [0, undefined] };
  }
  return { ...base, kind: "line", unit: unit.symbol, step: STEP_UNITS.includes(unit.symbol), bounds: undefined };
}

export type ChartGroup = {
  /** The group key (see groupOf). */
  key: string;
  kind: ChartKind;
  unit: string;
  /** Members in a fixed order: off-peak before peak, then by name; the order fixes their colours. */
  members: PropertyChart[];
};

/** Properties of a source grouped into charts: tariffs of one meter together, the rest one chart each. */
export function groupProperties(properties: string[]): ChartGroup[] {
  const groups = new Map<string, ChartGroup>();
  for (const property of properties.filter(isCharted)) {
    const chart = chartFor(property);
    // Only meter tariffs are stacked; other properties sharing a name stem stay apart.
    const key = chart.kind === "bars" ? chart.group : property;
    const group = groups.get(key) ?? { key, kind: chart.kind, unit: chart.unit, members: [] };
    group.members.push(chart);
    groups.set(key, group);
  }
  const rank = (p: string) => (tariffOf(p) === "hi" ? 1 : 0);
  for (const g of groups.values()) {
    g.members.sort((a, b) => rank(a.property) - rank(b.property) || a.property.localeCompare(b.property));
  }
  return [...groups.values()];
}
