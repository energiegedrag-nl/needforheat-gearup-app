# Graphs of measurements

How the app shows the data a source uploads, and why. The design follows [Home Assistant](https://www.home-assistant.io) (HA), whose charts many people already know; see [Credits](#credits).

## What participants want to see

Participants in a study are not data analysts. From the questions they ask and from what HA users put on their dashboards:

1. **Is my device working?** The latest value and when it came in, and whether data is still arriving. A device that uploads every few hours has no data for the last hours: the chart says *not received yet* there instead of showing a gap that looks like a fault.
2. **How warm (or stuffy, or humid) was it?** Today and the last 24 hours most of all: a line over the day, with the heating going on in the morning and off at night.
3. **How much did I use?** Electricity and gas per hour, day or month, as bars, with the total of the period. Off-peak and peak are stacked in one bar.
4. **Compare with before.** Yesterday against today, last week against this week: arrows to step back, and the same window for all charts of a source so they line up.
5. **Look closer.** A spike in CO₂ or a cold night: pinch to zoom in, tap for the exact value and time.

Researchers have the Cockpit; the app shows what helps a participant understand and trust the measurements.

## Chart kinds

The chart follows from the property name ([physiquant__unit](https://github.com/energietransitie/physiquant__unit)), so a new property of a new device type gets a sensible chart without a change to the app (`src/lib/charts/kinds.ts`):

| Data | Example | Chart | HA counterpart |
|---|---|---|---|
| Measurement | `temp_in__degC`, `co2__ppm`, `battery_voltage__V` | Line; when there are many points a mean per 5 min, hour, day or week with a band from lowest to highest | History graph; statistics graph (mean, min, max) |
| Fraction `__0` | `rel_humidity__0` | Line in %, axis kept within 0–100 % | idem, unit % |
| Count | `occupancy__p` | Line in steps | History graph of an integer sensor |
| Meter reading `_cum` | `e_use_lo_cum__kWh`, `g_use_cum__m3` | Bars of the use per hour, day, week or month; tariffs `_lo` and `_hi` stacked | Energy dashboard; statistics graph with *change*; `state_class: total_increasing` |
| State `bool`, `cat`, `str` | a future `heating_on__bool` | Timeline of coloured bands | History panel timeline |
| Settings, diagnostics | `upload_interval__s`, `booted_fw`, `dsmr_version__0` | Not shown | (HA hides diagnostic entities from the default history) |

The unit on the value axis comes from the same suffix (`src/lib/units/units.ts`): °C, ppm, kWh, m³, %.

### Several series in one chart

As in HA's history graph, where entities with the same unit share a graph:

- lines of the same unit and level (see below) share a chart, one colour each; the tooltip lists them all;
- the tariffs of a meter are stacked in one bar;
- the catalog can put properties in one chart by name (`chart`), and draw a meter below the zero line (`below`): use of electricity up, return down, as in HA's energy dashboard. The headline is then the net amount, and the axis labels stay positive on both sides;
- the legend shows each series with its latest value (lines) or its total (meters); tap a name to hide or show the series, as in HA. A series keeps its colour when others are hidden.

## Main charts first: adding a device type

A participant sees the **main** charts of a device first: what the device is for, as its manual and FAQ tell. The rest sits under two folds, opened with a tap and fetched only then, as HA shows the *diagnostic* entities of a device under a fold:

| Level | What | Examples |
|---|---|---|
| `main` | What the manual's *What does it measure?* lists | `co2__ppm`, `temp_in__degC`, `rel_humidity__0`, `occupancy__p`; `e_use_*_cum__kWh`, `e_ret_*_cum__kWh`, `g_use_cum__m3` |
| `more` | Other measurements: every property not in the catalog | `heat_tr_building_cond__W_K_1` |
| `diagnostic` | Whether the device itself is well | `battery_*`, `bbase_*`, `co2_cal_correction__ppm`, `onboarded__p` |

**For the programmer of a new device type:** the property names (physiquant__unit) already give the chart kind, the unit and the axis. To say what matters, add a line per property (or a pattern for a family of them) to `CATALOG` in `apps/expo/src/lib/charts/catalog.ts`:

```ts
// My heat pump module, FAQ question 1: "What does it measure?"
{ match: /^temp_supply__degC$/, level: "main" },
{ match: /^temp_return__degC$/, level: "main" }, // same unit and level: one chart with both lines
{ match: /^e_hp_use_cum__kWh$/, level: "main" },
{ match: /^compressor_starts__p$/, level: "diagnostic" },
```

Main charts come in the order of the catalog, so follow the order of the manual. Add a title for a chart that combines properties under `screens.measurements.chart.groups.<chart>` in `src/lang/*.json`, and the name of each property under `hooks.property_translation`. Settings that tell a participant nothing over time (intervals, versions) go in `NOT_CHARTED` in `kinds.ts`. A property that is not in the catalog still gets a chart, under *More measurements*.

## Time

- **Buttons for the window**, as in HA's date pickers and energy dashboard: a length (day, week, month, year), either **up to now** (last 24 hours, 7 days, 30 days, 12 months: HA's `now-24h`, `now-7d`, `now-30d`, `now-12m`) or as a **calendar** period (today, this week, this month, this year). Rolling days and months are whole ones (the last 7 days are today and the 6 days before), as HA's `now-12m`, so a bar per day or month is never cut in half. A meter opens on the last 7 days of daily bars; everything else on the last 24 hours (HA's more-info dialog). The choice is remembered per device.
- **Arrows** step a whole period back or forward; *Back to now* returns to the current one. The label says *Today*, *This week* and so on, with the dates.
- **Calendar periods in the home time zone** (from the weather location, else the phone's), weeks from Monday; day boundaries over the change to and from summer time are right (23 and 25-hour days).
- **The bucket follows the visible span**: zooming into a week of hourly means shows the raw measurements again once fewer than about 600 points are in view. Meters go from monthly to weekly, daily and hourly bars.

## Interaction

As in HA's charts on a phone:

- **Pinch** to zoom: fingers side by side zoom time, one above the other zoom the value axis (lines only). Zooming stays inside the chosen period.
- **Drag** moves a zoomed chart; on a chart that is not zoomed, dragging reads values along the line.
- **Tap** shows a crosshair and a box with time and value (for a mean also lowest–highest; for stacked bars every tariff and the total). Tap again to hide.
- **Double tap**, or the *Zoom out* button, shows the whole period again.

## Look

- Light and dark follow the app's theme (`brand.json`); series colours have their own steps per mode, checked for colour blindness and contrast (`src/lib/charts/theme.ts`).
- Round values on the value axis (steps of 1, 2, 2.5 or 5 times a power of ten); bars start at 0, lines do not (19–22 °C would be flat).
- Time labels never overlap; a new day, month or year is written in bold.
- Every series has a name in the legend and in the tooltip, so colour is never the only cue.

## Code

| File | Role |
|---|---|
| `src/lib/charts/kinds.ts` | Chart kind, unit and grouping from property names |
| `src/lib/charts/catalog.ts` | Main, more and diagnostic charts per property; properties in one chart |
| `src/lib/charts/periods.ts` | Periods, stepping, labels |
| `src/lib/charts/buckets.ts` | Means with min/max, meter bars, timeline bands, gaps |
| `src/lib/charts/ticks.ts` | Value and time axes |
| `src/lib/charts/layout.ts` | The chart as simple shapes, including tooltip and *not received yet* |
| `src/components/charts/Chart.tsx` | Draws the shapes with react-native-svg; gestures |
| `src/components/charts/ChartCard.tsx`, `PeriodBar.tsx` | Card with title, headline value, legend; the period buttons |
| `scripts/chart-preview.ts` | Renders sample charts to HTML, light and dark, to check the look without a phone |

Everything in `src/lib/charts` is pure and unit tested (`yarn jest -c jest.unit.config.js src/lib/charts`).

## Not yet

- **Aggregation on the server.** The app fetches the raw measurements of the period; a year of readings every 10 minutes is about 50 000 values per property. HA keeps long-term statistics (5-minute and hourly) for this; the server API could offer means per hour and day.
- **Display names from the server** per device type and campaign, instead of the translations in the app (see TODO *graphs*).
- **Energy queries** (heat signature and the like) are single values, shown on their own screens; the charts are for continuous monitoring data.
- **Compare devices**: the same property of two devices (two rooms) in one chart; the grouping supports it, the screen still shows one device at a time.
- **The catalog in the manuals**: the levels could move to `devices/<type>/details.json` in needforheat-manuals, served with the manual, so a new device type needs no app release.
- **Compare with the previous period** as a second, faded series (HA's energy dashboard *compare* option).

## Credits

The chart kinds, the period buttons, the default windows, the min/max band and the zoom gestures follow Home Assistant's frontend ([home-assistant/frontend](https://github.com/home-assistant/frontend)) and companion apps. Home Assistant is © the Home Assistant authors and licensed under the [Apache License 2.0](https://github.com/home-assistant/frontend/blob/dev/LICENSE.md). No code was copied: the app is React Native, HA's frontend is Lit with ECharts; this is a re-implementation of the ideas. "Home Assistant" is a trademark of the Open Home Foundation; this app is not affiliated with it.
