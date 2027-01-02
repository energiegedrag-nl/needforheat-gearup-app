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
 * - a state (yes/no, a category or text) is a timeline of coloured bands, as in HA's history panel. The
 *   texts of a category come from charts.json, also for an older one uploaded as a code (1, 2).
 */
import { parseUnit, splitPropertyName } from "../units/units";
import { CATALOG, CatalogEntry, LEVELS, Level, Values, catalogOf } from "./catalog";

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
  /** A meter drawn below the zero line (see catalog.ts). */
  below?: boolean;
  /** How people read the values of a category (see catalog.ts). */
  values?: Values;
  /** In a chart that compares devices: the device this member comes from, and how to call it. */
  source?: string;
  sourceLabel?: string;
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
  /_meter_time__str$/,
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
  /** The group key: a `chart` from the catalog, a meter without tariff tokens (see groupOf), or a unit. */
  key: string;
  kind: ChartKind;
  unit: string;
  /** Main charts first; see catalog.ts. */
  level: Level;
  /** Members in a fixed order (catalog, then off-peak before peak, then by name); the order fixes their colours. */
  members: PropertyChart[];
};

/**
 * Properties of a source grouped into charts, main charts first (see catalog.ts): tariffs of one meter in one
 * bar, lines of the same unit and level in one chart (as Home Assistant's history graph does), and whatever the
 * catalog puts together.
 */
export function groupProperties(properties: string[], catalog: CatalogEntry[] = CATALOG): ChartGroup[] {
  const groups = new Map<string, ChartGroup & { rank: number }>();
  const infos = new Map(properties.map(p => [p, catalogOf(p, catalog)]));
  for (const property of properties.filter(isCharted)) {
    const info = infos.get(property)!;
    const chart: PropertyChart = {
      ...chartFor(property),
      below: info.below,
      ...(info.values && { kind: "timeline", unit: "", factor: 1, step: false, bounds: undefined, values: info.values }),
    };
    const key =
      info.chart ??
      (chart.kind === "bars"
        ? chart.group
        : chart.kind === "line" && chart.unit
          ? `${info.level}_${chart.unit}`.replace(/[^\w]/g, "_")
          : property);
    const group = groups.get(key) ?? { key, kind: chart.kind, unit: chart.unit, level: info.level, rank: info.rank, members: [] };
    // Only charts of one kind and unit can share a chart; anything else stays apart.
    if (group.kind !== chart.kind || group.unit !== chart.unit) {
      groups.set(property, { key: property, kind: chart.kind, unit: chart.unit, level: info.level, rank: info.rank, members: [chart] });
      continue;
    }
    group.members.push(chart);
    group.rank = Math.min(group.rank, info.rank);
    groups.set(key, group);
  }
  const tariffRank = (p: string) => (tariffOf(p) === "hi" ? 1 : 0);
  for (const g of groups.values()) {
    g.members.sort(
      (a, b) =>
        infos.get(a.property)!.rank - infos.get(b.property)!.rank ||
        tariffRank(a.property) - tariffRank(b.property) ||
        a.property.localeCompare(b.property)
    );
  }
  return [...groups.values()]
    .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.rank - b.rank || a.key.localeCompare(b.key))
    .map(g => ({ key: g.key, kind: g.kind, unit: g.unit, level: g.level, members: g.members }));
}

/**
 * Charts over several devices, as Home Assistant's history graph shows entities of several devices: the charts of
 * all their properties, and a property that more devices have (the temperature of two rooms) as one series per
 * device in the same chart.
 */
export function groupAcrossSources(
  sources: { name: string; label: string; properties: string[] }[],
  catalog: CatalogEntry[] = CATALOG
): ChartGroup[] {
  const names = [...new Set(sources.flatMap(s => s.properties))];
  return groupProperties(names, catalog).map(group => ({
    ...group,
    members: group.members.flatMap(member =>
      sources.filter(s => s.properties.includes(member.property)).map(s => ({ ...member, source: s.name, sourceLabel: s.label }))
    ),
  }));
}
