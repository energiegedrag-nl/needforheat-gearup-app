# Graphs of measurements

How the app shows the data a source uploads, and why. The design follows [Home Assistant](https://www.home-assistant.io) (HA), whose charts many people already know; see [Credits](#credits).

## What participants want to see

Participants in a study are not data analysts. From the questions they ask and from what HA users put on their dashboards:

1. **Is my device working?** The latest value and when it came in, and whether data is still arriving. A device that uploads every few hours has no data for the last hours: the chart says *not received yet* there instead of showing a gap that looks like a fault.
2. **How warm (or stuffy, or humid) was it?** Today and the last 24 hours most of all: a line over the day, with the heating going on in the morning and off at night.
3. **How much did I use?** Electricity and gas per hour, day or month, as bars, with the total of the period. Off-peak and peak are stacked in one bar.
4. **Compare with before.** Yesterday against today, last week against this week: arrows to step back, and the same window for all charts of a source so they line up.
5. **Look closer.** A spike in CO₂ or a cold night: zoom in and move with two fingers, in time and in value at once; tap for the exact value and time. The value axis follows the data until the fingers change it, for lines and bars alike. Double tap to see everything again.

Researchers have the Cockpit; the app shows what helps a participant understand and trust the measurements.

## Chart kinds

The chart follows from the property name ([physiquant__unit](https://github.com/henriterhofte/physiquant__unit)), so a new property of a new device type gets a sensible chart without a change to the app (`src/lib/charts/kinds.ts`):

| Data | Example | Chart | HA counterpart |
|---|---|---|---|
| Measurement | `temp_in__degC`, `co2__ppm`, `battery_voltage__V` | Line; when there are many points a mean per 5 min, hour, day or week with a band from lowest to highest | History graph; statistics graph (mean, min, max) |
| Fraction `__0` | `rel_humidity__0` | Line in %, axis kept within 0–100 % | idem, unit % |
| Count | `occupancy__p` | Line in steps | History graph of an integer sensor |
| Meter reading `_cum` | `e_use_lo_cum__kWh`, `g_use_cum__m3` | Bars of the use per hour, day, week or month; tariffs `_lo` and `_hi` stacked | Energy dashboard; statistics graph with *change*; `state_class: total_increasing` |
| State `bool`, `cat`, `str` | a future `heating_on__bool` | Timeline of coloured bands | History panel timeline |
| Settings, diagnostics | `upload_interval__s`, `booted_fw`, `dsmr_version__0` | Not shown | (HA hides diagnostic entities from the default history) |

The unit on the value axis comes from the same suffix (`src/lib/units/units.ts`): °C, ppm, kWh, m³, %.

### Missing readings of a meter

A meter keeps counting while its readings are missing, so the use in the gap is known, but not when it was used. The app spreads it evenly over the gap, in paler bars; tapping one says from when to when there were no measurements. All of it in the first bar after the gap looked like a peak that never was. A gap is a stretch of more than three times the usual interval, or a whole bar without a reading. When a period starts or ends in a gap, the app also fetches the nearest reading before or after it (up to a year away), so only the share within the period counts in its total. Readings that arrive late from a device's buffer replace the estimate.

### Several series in one chart

As in HA's history graph, where entities with the same unit share a graph:

- lines of the same unit and level (see below) share a chart, one colour each; the tooltip lists them all;
- the tariffs of a meter are stacked in one bar;
- the catalog can put properties in one chart by name (`chart`), and draw a meter below the zero line (`below`): use of electricity up, return down, as in HA's energy dashboard. The headline is then the net amount, and the axis labels stay positive on both sides;
- the legend shows each series with its latest value (lines) or its total (meters); tap a name to hide or show the series, as in HA. A series keeps its colour when others are hidden.

### Compare

Two buttons under the period:

- **Previous period**, as the *compare* option of HA's energy dashboard: the same series one period earlier (yesterday, last week, the 12 months before), moved onto this period. A line becomes a thin dashed line in the same colour; a bar a narrow pale bar to the left of the current one. The tooltip and the headline give the total of the previous period too.
- **All devices**, as HA's history graph shows entities of several devices: the charts of all devices on one page, and a property that more devices have (the temperature of two rooms) as one chart with a line per device, named after the device type and numbered when there are more of one type.

## Main charts first: adding a device type

A participant sees the **main** charts of a device first: what the device is for, as its manual and FAQ tell. The rest sits under two folds, opened with a tap and fetched only then, as HA shows the *diagnostic* entities of a device under a fold:

| Level | What | Examples |
|---|---|---|
| `main` | What the manual's *What does it measure?* lists | `co2__ppm`, `temp_in__degC`, `rel_humidity__0`, `occupancy__p`; `e_use_*_cum__kWh`, `e_ret_*_cum__kWh`, `g_use_cum__m3` |
| `more` | Other measurements: every property not in the catalog | `heat_tr_building_cond__W_K_1` |
| `diagnostic` | Whether the device itself is well | `battery_*`, `bbase_*`, `co2_cal_correction__ppm`, `onboarded__p` |

**For the programmer of a new device type:** the property names (physiquant__unit) already give the chart kind, the unit and the axis. To say what matters, add `docs/manuals/charts.json` to the firmware repository, next to the manuals. The manual server serves it at `/devices/<device type>/charts.json` and the app reads it, so a new device type needs no app release:

```json
{
  "properties": [
    { "match": "temp_supply__degC", "level": "main", "names": { "nl-NL": "Aanvoertemperatuur", "en-US": "Supply temperature" } },
    { "match": "temp_return__degC", "level": "main", "names": { "nl-NL": "Retourtemperatuur", "en-US": "Return temperature" } },
    { "match": "e_hp_use_cum__kWh", "level": "main" },
    { "match": "compressor_starts__p", "level": "diagnostic" }
  ]
}
```

`match` is a property name or a regular expression for whole names (`e_use_(lo_|hi_)?cum__kWh`); `chart` puts properties in one chart (titles under `charts`), `below` draws a meter below the zero line. Main charts come in the order of the file, so follow the order of the manual. Format: [needforheat-manual-server, docs/device-repo-manuals.md](https://github.com/energiegedrag-nl/needforheat-manual-server/blob/main/docs/device-repo-manuals.md). Examples: the living room module and the P1 reader.

- **Categories**: the programmer of the firmware defines the values of a category and what they mean. The firmware uploads a property that ends in `__cat` with a short fixed label (`alkaline`); the server passes it on as it is. How people read it, per language, stands under `values` in charts.json, in the order of the colours:

  ```json
  { "match": "bbase_cells_type__cat", "level": "diagnostic",
    "values": { "NiMH": { "nl-NL": "Oplaadbaar (NiMH)", "en-US": "Rechargeable (NiMH)" },
                "alkaline": { "nl-NL": "Alkaline", "en-US": "Alkaline" } } }
  ```

  The app draws a coloured bar with a legend, and knows no categories itself: a value without a text is shown as it is. An older category uploaded as a code (1, 2) works the same way, with the codes under `values`; `"0"` is drawn grey, for off or unknown.
- **Names**: a campaign's display names on the server (`property_labels`, set in the Cockpit) come first, then `names` in charts.json, then the app's translations (`hooks.property_translation`).
- **Built-in default**: `CATALOG` in `apps/expo/src/lib/charts/catalog.ts` holds the same for the NeedForHeat device types; it applies to whatever charts.json leaves out, and when the manual server can not be reached.
- Settings that tell a participant nothing over time (intervals, versions) go in `NOT_CHARTED` in `kinds.ts`. A property that is listed nowhere still gets a chart, under *More measurements*.

## Long periods: means from the server

For a period of more than 3 days the app asks the server for a mean, lowest and highest value and the last value per hour (up to 93 days) or per day (`/device/{name}/measurements?aggregate=hour&tz=Europe/Amsterdam`, needforheat-server-api), as HA keeps hourly long-term statistics. A year is then 365 buckets instead of about 50 000 measurements. The chart never shows finer buckets than it received; zooming in on a week of a year shows daily means. A server without `aggregate` returns the measurements, and the chart aggregates them itself.

A mean is drawn in the middle of its bucket, but never after the last measurement in it (the server sends its time as `last_time`) and never before the first. So the bucket still filling, this hour or today, never puts a point in the *not received yet* stretch. For the same reason the last state of a timeline ends at the last reading.

## Code

| File | Role |
|---|---|
| `src/lib/charts/kinds.ts` | Chart kind, unit and grouping from property names |
| `src/lib/charts/catalog.ts` | Main, more and diagnostic charts per property; properties in one chart; charts.json merged in |
| `src/lib/charts/readings.ts` | Server aggregates or measurements to readings |
| `src/api/charts.ts`, `src/hooks/charts/` | Fetching measurements (aggregated), charts.json, names; the previous period; devices together |
| `src/lib/charts/periods.ts` | Periods, stepping, labels |
| `src/lib/charts/buckets.ts` | Means with min/max, meter bars, timeline bands, gaps |
| `src/lib/charts/ticks.ts` | Value and time axes |
| `src/lib/charts/layout.ts` | The chart as simple shapes, including tooltip and *not received yet* |
| `src/components/charts/Chart.tsx` | Draws the shapes with react-native-svg; gestures |
| `src/components/charts/ChartCard.tsx`, `PeriodBar.tsx` | Card with title, headline value, legend; the period buttons |
| `scripts/chart-preview.ts` | Renders sample charts to HTML, light and dark, to check the look without a phone |

Everything in `src/lib/charts` is pure and unit tested (`yarn jest -c jest.unit.config.js src/lib/charts`).

## Not yet

- **Energy queries** (heat signature and the like) are single values, shown on their own screens; the charts are for continuous monitoring data.
- **Choosing devices to compare**: *All devices* shows them all; HA lets you pick entities.
- **Readability after user feedback** (for inspiration: [emonCMS](https://emoncms.org/)).

## Credits

The chart kinds, the period buttons, the default windows, the min/max band and the zoom gestures follow Home Assistant's frontend ([home-assistant/frontend](https://github.com/home-assistant/frontend)) and companion apps. Home Assistant is © the Home Assistant authors and licensed under the [Apache License 2.0](https://github.com/home-assistant/frontend/blob/dev/LICENSE.md). No code was copied: the app is React Native, HA's frontend is Lit with ECharts; this is a re-implementation of the ideas. "Home Assistant" is a trademark of the Open Home Foundation; this app is not affiliated with it.
