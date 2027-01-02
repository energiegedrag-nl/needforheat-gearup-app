import { useQuery } from "@tanstack/react-query";

import { fetchRemoteCharts } from "@/api/charts";
import { STALE_TIME_MS } from "@/lib/queryCache/policy";

/**
 * The query for the charts.json of a device type. Small, and kept on the phone (lib/queryCache): the last known texts
 * show at once and newer ones are fetched in the background. Not fresh for a day, as it was until 4.14.0: new texts of
 * a firmware then did not show until the next day, also not after a restart or an update of the app.
 */
export const remoteChartsQuery = (type: string) => ({
  queryKey: ["remoteCharts", type],
  queryFn: () => fetchRemoteCharts(type),
  staleTime: STALE_TIME_MS,
  retry: false,
});

/** The charts.json of one device type; nothing while the type is not known. */
export default function useRemoteCharts(type: string | null | undefined) {
  return useQuery({ ...remoteChartsQuery(type ?? ""), enabled: !!type });
}
