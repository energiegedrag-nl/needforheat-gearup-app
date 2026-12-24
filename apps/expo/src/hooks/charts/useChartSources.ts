import { MANUAL_URL } from "@env";
import { useQueries } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { fetchRemoteCharts } from "@/api/charts";
import { fetchDeviceProperties } from "@/api/device";
import usePropertyLabels from "@/hooks/propertylabels/usePropertyLabels";
import { catalogOf, chartTitles, mergeCatalogs } from "@/lib/charts/catalog";
import { ChartGroup, groupAcrossSources, groupProperties } from "@/lib/charts/kinds";
import { withSuffix } from "@/lib/rooms";
import { Property } from "@/types/api";

const ONE_DAY__ms = 24 * 3600_000;

type Device = { name?: string | null; type?: string | null };

/** The display name of a device type in a language (display_names.json, served with the manuals). */
async function fetchTypeName(type: string): Promise<Record<string, string>> {
  try {
    const response = await fetch(`${MANUAL_URL}/devices/${encodeURIComponent(type)}`);
    return response.ok ? ((await response.json()) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/**
 * What the measurements screen charts: the groups of one device, or with `compare` of all devices together (a
 * property that more devices have becomes one chart with a series per device). Also the names to show: the
 * campaign's display names from the server first, then the device type's charts.json, then the app's translations.
 */
export default function useChartSources(devices: Device[] | undefined, selected: string | undefined, compare: boolean, language: string, suffixOf?: (device: string) => string | undefined) {
  const locale = language === "nl-NL" || language === "nl" ? "nl-NL" : "en-US";
  const list = useMemo(() => (devices ?? []).filter((d): d is { name: string; type?: string | null } => !!d.name), [devices]);
  const shown = compare ? list : list.filter(d => d.name === selected);
  const types = [...new Set(list.map(d => d.type).filter((t): t is string => !!t))];

  const propertyQueries = useQueries({
    queries: shown.map(d => ({ queryKey: ["properties", d.name], queryFn: () => fetchDeviceProperties(d.name) })),
  });
  const chartQueries = useQueries({
    queries: types.map(type => ({ queryKey: ["remoteCharts", type], queryFn: () => fetchRemoteCharts(type), staleTime: ONE_DAY__ms, retry: false })),
  });
  const nameQueries = useQueries({
    queries: compare ? types.map(type => ({ queryKey: ["typeName", type], queryFn: () => fetchTypeName(type), staleTime: ONE_DAY__ms, retry: false })) : [],
  });
  const { data: labels } = usePropertyLabels(locale);

  const propertiesKey = propertyQueries.map(q => q.dataUpdatedAt).join(",");
  const chartsKey = chartQueries.map(q => q.dataUpdatedAt).join(",");
  const namesKey = nameQueries.map(q => q.dataUpdatedAt).join(",");

  const propertiesBySource = useMemo(() => {
    const map: Record<string, Property[]> = {};
    shown.forEach((d, i) => (map[d.name] = propertyQueries[i]?.data ?? []));
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertiesKey, shown.map(d => d.name).join(",")]);

  // The charts.json of the device types shown, first the selected one's.
  const remotes = useMemo(() => {
    const wanted = [...new Set(shown.map(d => d.type).filter((t): t is string => !!t))];
    return wanted.map(type => chartQueries[types.indexOf(type)]?.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartsKey, shown.map(d => d.type).join(",")]);
  const catalog = useMemo(() => mergeCatalogs(remotes), [remotes]);
  const titles = useMemo(() => chartTitles(remotes), [remotes]);

  const groups: ChartGroup[] = useMemo(() => {
    if (!compare) return groupProperties((propertiesBySource[selected ?? ""] ?? []).map(p => p.name), catalog);
    // A device is called by its type ("woonkamermodule"), numbered when there are more of one type.
    const counts: Record<string, number> = {};
    const seen: Record<string, number> = {};
    shown.forEach(d => (counts[d.type ?? ""] = (counts[d.type ?? ""] ?? 0) + 1));
    const sources = shown.map(d => {
      const type = d.type ?? "";
      const typeName = nameQueries[types.indexOf(type)]?.data?.[locale] ?? type ?? d.name;
      seen[type] = (seen[type] ?? 0) + 1;
      // By its room when the participant chose one, else the end of its name.
      const label = withSuffix(typeName, counts[type] > 1 ? suffixOf?.(d.name) ?? String(seen[type]) : undefined);
      return { name: d.name, label: label.charAt(0).toUpperCase() + label.slice(1), properties: (propertiesBySource[d.name] ?? []).map(p => p.name) };
    });
    return groupAcrossSources(sources, catalog);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compare, selected, propertiesBySource, catalog, namesKey, locale, shown.map(d => suffixOf?.(d.name)).join(",")]);

  const propertiesOf = useCallback((source: string) => propertiesBySource[source] ?? [], [propertiesBySource]);
  const nameOf = useCallback(
    (property: string) => labels?.[property] ?? catalogOf(property, catalog).names?.[locale],
    [labels, catalog, locale]
  );
  const titleOf = useCallback((key: string) => titles[key]?.[locale], [titles, locale]);

  return { groups, propertiesOf, nameOf, titleOf, isLoading: propertyQueries.some(q => q.isLoading) };
}
