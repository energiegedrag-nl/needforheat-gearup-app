import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchChartMeasurements } from "@/api/charts";
import { fetchEnergyQueryMeasurements } from "@/api/energyquery";
import { ChartGroup, PropertyChart } from "@/lib/charts/kinds";
import { Series } from "@/lib/charts/layout";
import { Period, shiftPeriod } from "@/lib/charts/periods";
import { ChartData, serverAggregate, toReadings } from "@/lib/charts/readings";
import { Property } from "@/types/api";

const HOUR = 3600_000;

/** The server compares with its UTC times as "YYYY-MM-DD HH:mm:ss". */
const serverTime = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

/** The source (device) of a member: its own in a chart that compares devices, else the chart's. */
const sourceOf = (member: PropertyChart, fallback: string) => member.source ?? fallback;

/**
 * The readings of the properties of a chart over a period, as series for the chart. Fetched from a little before
 * the period, so a line runs on from the left edge and a meter's first bar has a reading to count from. For a long
 * period the server is asked for means per hour or day. With `withPrevious` the same members are also fetched for
 * the period before, moved onto this one, as faded series to compare with.
 */
export default function useChartSeries(
  source: { name: string; type: "device" | "energy_query" },
  group: ChartGroup,
  propertiesOf: (source: string) => Property[],
  period: Period,
  labelOf: (member: PropertyChart) => string,
  zone: string,
  withPrevious = false,
  previousWord = ""
) {
  const margin = group.kind === "bars" ? 24 * HOUR : HOUR;
  const aggregate = source.type === "device" ? serverAggregate(group.kind, period.end - period.start) : undefined;
  const previous = shiftPeriod(period, -1, zone);
  const periods = withPrevious ? [period, previous] : [period];

  const requests = periods.flatMap((p, pi) =>
    group.members.map(m => {
      const from = sourceOf(m, source.name);
      return {
        member: m,
        previous: pi === 1,
        from,
        property: propertiesOf(from).find(prop => prop.name === m.property),
        start: serverTime(p.start - margin),
        // A period that is still running is fetched without an end: the key stays the same, a refresh adds data.
        end: p.end > Date.now() ? undefined : serverTime(p.end),
      };
    })
  );

  const queryClient = useQueryClient();
  const queries = useQueries({
    queries: requests.map(r => ({
      // "chart": its own key, the data differ from other measurement queries (useMeasurements).
      queryKey: [
        "measurementsSchema",
        "chart",
        source.type,
        r.from,
        { property: r.property?.id, start: r.start, end: r.end, aggregate, zone },
      ],
      queryFn: async (): Promise<ChartData> =>
        source.type === "device"
          ? fetchChartMeasurements(r.from, { property: r.property?.id, start: r.start, end: r.end, aggregate, tz: aggregate ? zone : undefined })
          : {
              aggregated: false,
              measurements: await fetchEnergyQueryMeasurements(r.from, { property: r.property?.id, start: r.start, end: r.end }),
            },
      enabled: r.property?.id !== undefined,
      staleTime: 60_000,
    })),
  });

  /**
   * The data of request i, or else the last data of the same series under an older key: a period up to now starts
   * a new key every hour (its start moves on), and without this the chart was empty, or "could not be fetched" with
   * the server down, until the new key had loaded.
   */
  const dataOf = (i: number): ChartData | undefined => {
    if (queries[i].data !== undefined) return queries[i].data;
    const r = requests[i];
    if (r.end !== undefined) return undefined;
    let best: { at: number; data: ChartData } | undefined;
    for (const q of queryClient.getQueryCache().findAll(["measurementsSchema", "chart", source.type, r.from])) {
      const args = q.queryKey[4] as { property?: number; end?: string; aggregate?: unknown; zone?: string } | undefined;
      const sameSeries =
        !!args &&
        args.end === undefined &&
        args.property === r.property?.id &&
        args.aggregate === aggregate &&
        args.zone === zone;
      if (!sameSeries) continue;
      if (q.state.data !== undefined && (!best || q.state.dataUpdatedAt > best.at))
        best = { at: q.state.dataUpdatedAt, data: q.state.data as ChartData };
    }
    return best?.data;
  };

  const series: Series[] = useMemo(
    () => {
      const shift = period.start - previous.start;
      return requests.map((r, i) => {
        const { readings, resolution } = toReadings(dataOf(i), group.kind, r.member.factor, aggregate);
        const moved = r.previous
          ? (readings as { time: number; last?: number }[]).map(x => ({ ...x, time: x.time + shift, ...(x.last !== undefined && { last: x.last + shift }) }))
          : readings;
        return {
          key: `${r.previous ? "previous:" : ""}${r.from}|${r.member.property}`,
          label: r.previous ? `${labelOf(r.member)} (${previousWord})` : labelOf(r.member),
          readings: moved,
          below: r.member.below,
          resolution,
          // The previous period of a member has the member's colour.
          color: i % group.members.length,
          previous: r.previous,
        } as Series;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queries.map(q => q.dataUpdatedAt).join(","), group.key, group.members.length, labelOf, withPrevious, period.start, previousWord]
  );

  // Loading and error only when there is nothing to show: a failed refresh keeps the last data on screen (the
  // screen's RefreshStatus says the refresh failed).
  const hasData = requests.map((_, i) => dataOf(i) !== undefined);
  return {
    series,
    isLoading: queries.some((q, i) => q.isLoading && q.fetchStatus !== "idle" && !hasData[i]),
    isError: queries.some((q, i) => q.isError && !hasData[i]),
  };
}
