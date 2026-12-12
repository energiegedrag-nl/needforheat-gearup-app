import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchDeviceMeasurements } from "@/api/device";
import { fetchEnergyQueryMeasurements } from "@/api/energyquery";
import { ChartGroup } from "@/lib/charts/kinds";
import { Series } from "@/lib/charts/layout";
import { Period } from "@/lib/charts/periods";
import { Measurement, Property } from "@/types/api";

const HOUR = 3600_000;

/** The server compares with its UTC times as "YYYY-MM-DD HH:mm:ss". */
const serverTime = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

/**
 * The readings of the properties of a chart over a period, as series for the chart. Fetched from a little before
 * the period, so a line runs on from the left edge and a meter's first bar has a reading to count from.
 */
export default function useChartSeries(
  source: { name: string; type: "device" | "energy_query" },
  group: ChartGroup,
  properties: Property[],
  period: Period,
  labelOf: (property: string) => string
) {
  const margin = group.kind === "bars" ? 24 * HOUR : HOUR;
  const start = serverTime(period.start - margin);
  // A period that is still running is fetched without an end: the key stays the same, a refresh adds new data.
  const end = period.end > Date.now() ? undefined : serverTime(period.end);
  const fetchFn = source.type === "device" ? fetchDeviceMeasurements : fetchEnergyQueryMeasurements;

  const members = group.members.map(m => ({ chart: m, property: properties.find(p => p.name === m.property) }));
  const queries = useQueries({
    queries: members.map(m => ({
      queryKey: ["measurementsSchema", source.name, { property: m.property?.id, start, end }],
      queryFn: () => fetchFn(source.name, { property: m.property?.id, start, end }),
      enabled: m.property?.id !== undefined,
      staleTime: 60_000,
    })),
  });

  const series: Series[] = useMemo(
    () =>
      members.map((m, i) => {
        const data: Measurement[] = queries[i].data ?? [];
        const numeric = group.kind !== "timeline";
        const readings = data
          .map(d => ({
            time: d.time * 1000,
            value: numeric ? Number(String(d.value).trim().replace(",", ".")) * m.chart.factor : String(d.value),
          }))
          .filter(r => !numeric || Number.isFinite(r.value as number))
          .sort((a, b) => a.time - b.time);
        return { key: m.chart.property, label: labelOf(m.chart.property), readings, below: m.chart.below } as Series;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queries.map(q => q.dataUpdatedAt).join(","), group.key, labelOf]
  );

  return {
    series,
    isLoading: queries.some(q => q.isLoading && q.fetchStatus !== "idle"),
    isError: queries.some(q => q.isError),
  };
}
