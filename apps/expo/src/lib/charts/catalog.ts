/**
 * Which charts come first, which come after "more measurements", and which are diagnostics. A device type says
 * so in `docs/manuals/charts.json` of its firmware repository, served by the manual server (see
 * docs/graphs.md, "Adding a device type"); the list below is the built-in default for the device types of
 * NeedForHeat, used for what that file does not say and when it can not be fetched.
 *
 * As in Home Assistant (https://www.home-assistant.io, Apache-2.0), where an integration marks entities that
 * are not the point of a device as `diagnostic` (shown under a fold on the device page) and a dashboard shows
 * the main ones: here a participant sees the main charts first; the others are a tap away.
 *
 * Levels:
 * - main: what the device is for, as its manual and FAQ tell the participant ("what does it measure?");
 * - more: other measurements; the level of every property not in this list;
 * - diagnostic: whether the device itself is well (battery, power supply, sensor corrections).
 *
 * Within a level, charts come in the order of this list; properties not in it follow by name.
 *
 * Several properties in one chart, as in Home Assistant's history graph:
 * - lines of the same unit and level share a chart (HA puts entities with the same unit in one graph), so the
 *   temperatures of two sensors can be compared;
 * - meter tariffs (`_lo`, `_hi`) are stacked in one bar;
 * - `chart` puts properties in one chart by name, also when the rule above would not; with `below`, a meter
 *   is drawn below the zero line, as the return of electricity in HA's energy dashboard.
 */

export type Level = "main" | "more" | "diagnostic";

export const LEVELS: Level[] = ["main", "more", "diagnostic"];

export type CatalogEntry = {
  /** The property name, or a pattern for a family of names (tariffs, a prefix). */
  match: RegExp;
  level: Level;
  /** Properties with the same `chart` are drawn in one chart; its title is `chart.groups.<chart>`. */
  chart?: string;
  /** A meter drawn below the zero line (bars only), such as the return of electricity. */
  below?: boolean;
  /** The name of the property per language ("nl-NL", "en-US"), without the unit. */
  names?: Record<string, string>;
  /** A category: how people read each value, per language. Comes from charts.json only: the firmware defines its values. */
  values?: Values;
};

/** The meaning of the values of a category, per value and language: { "alkaline": { "nl-NL": "Alkaline", ... } }. */
export type Values = Record<string, Record<string, string>>;

export const CATALOG: CatalogEntry[] = [
  // Living room module (needforheat-living-room-module-firmware), FAQ question 1: "Wat meet de woonkamermodule?"
  { match: /^co2__ppm$/, level: "main" },
  { match: /^temp_in__degC$/, level: "main" },
  { match: /^rel_humidity__0$/, level: "main" },
  { match: /^occupancy__p$/, level: "main" },
  // Smart meter module (needforheat-p1-reader-firmware): use and return of electricity, gas.
  { match: /^e_use_(lo_|hi_)?cum__kWh$/, level: "main", chart: "electricity" },
  { match: /^e_ret_(lo_|hi_)?cum__kWh$/, level: "main", chart: "electricity", below: true },
  { match: /^g_use_cum__m3$/, level: "main" },
  // Any device on an M5Stack CoreInk: its battery, and a BatteryBASE under it.
  { match: /^(battery_voltage__V|bbase_cells__V)$/, level: "diagnostic", chart: "voltage" },
  { match: /^(battery|bbase)_/, level: "diagnostic" },
  // Settings and corrections of a sensor.
  { match: /^co2_cal_correction__ppm$/, level: "diagnostic" },
  { match: /^onboarded__p$/, level: "diagnostic" },
];

/** How people read a value of a category (case does not matter); undefined when charts.json does not say. */
export function valueText(values: Values | undefined, value: string, locale: string): string | undefined {
  const names = Object.entries(values ?? {}).find(([v]) => v.toLowerCase() === value.toLowerCase())?.[1];
  return names?.[locale] ?? names?.["en-US"];
}

export type CatalogInfo = { level: Level; rank: number; chart?: string; below: boolean; names?: Record<string, string>; values?: Values };

/** What the catalog says about a property; `rank` is its place in the list (unknown properties last). */
export function catalogOf(property: string, catalog: CatalogEntry[] = CATALOG): CatalogInfo {
  const rank = catalog.findIndex(e => e.match.test(property));
  if (rank < 0) return { level: "more", rank: catalog.length, below: false };
  const entry = catalog[rank];
  return { level: entry.level, rank, chart: entry.chart, below: !!entry.below, names: entry.names, values: entry.values };
}

/** A catalog as fetched (charts.json): `match` is a property name or a regular expression for whole names. */
export type RemoteCatalog = {
  properties: { match: string; level: Level; chart?: string; below?: boolean; names?: Record<string, string>; values?: Values }[];
  charts?: Record<string, Record<string, string>>;
};

/**
 * The catalog for one or more device types: what their charts.json files say first (in their order), then the
 * built-in entries for everything they leave out. A pattern that is not a valid regular expression is skipped.
 */
export function mergeCatalogs(remotes: (RemoteCatalog | undefined)[], builtIn: CatalogEntry[] = CATALOG): CatalogEntry[] {
  const entries: CatalogEntry[] = [];
  for (const remote of remotes) {
    for (const p of remote?.properties ?? []) {
      try {
        entries.push({ match: new RegExp(`^(?:${p.match})$`), level: p.level, chart: p.chart, below: p.below, names: p.names, values: p.values });
      } catch {
        // An invalid pattern in a firmware repository must not break the charts.
      }
    }
  }
  return [...entries, ...builtIn];
}

/** Titles of combined charts per chart key and language, from the charts.json files (the first one wins). */
export function chartTitles(remotes: (RemoteCatalog | undefined)[]): Record<string, Record<string, string>> {
  const titles: Record<string, Record<string, string>> = {};
  for (const remote of remotes) for (const [key, names] of Object.entries(remote?.charts ?? {})) titles[key] ??= names;
  return titles;
}
