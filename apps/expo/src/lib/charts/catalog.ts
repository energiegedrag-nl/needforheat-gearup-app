/**
 * Which charts come first, which come after "more measurements", and which are diagnostics: the one place to
 * say so for a property of a (new) measurement device. See docs/graphs.md, "Adding a device type".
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
};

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

export type CatalogInfo = { level: Level; rank: number; chart?: string; below: boolean };

/** What the catalog says about a property; `rank` is its place in the list (unknown properties last). */
export function catalogOf(property: string, catalog: CatalogEntry[] = CATALOG): CatalogInfo {
  const rank = catalog.findIndex(e => e.match.test(property));
  if (rank < 0) return { level: "more", rank: catalog.length, below: false };
  const entry = catalog[rank];
  return { level: entry.level, rank, chart: entry.chart, below: !!entry.below };
}
