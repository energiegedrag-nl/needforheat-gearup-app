import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { fetchDevices } from "@/api/device";
import { pollInterval } from "@/lib/queryCache/backoff";
import useScreenFocused from "@/hooks/useScreenFocused";

/**
 * How often a screen that shows live device data asks the server for the devices again while it is in view (and the
 * app in the foreground): only the small device list, which carries each device's latest upload. Measurements are
 * fetched again only when that changes (see `onNewUploads`), so a screen left open shows a new upload within a minute.
 */
export const LIVE_DEVICES_POLL_MS = 60_000;

/** The latest upload of each device as last seen, for all screens together (one refresh per new upload). */
const seenUploads = new Map<string, number>();

/**
 * A device uploaded since we last looked: what was fetched of its measurements, battery and intervals is out of date. Marked
 * stale, so screens in view fetch again now and other screens when they come into view.
 */
export function onNewUploads(client: QueryClient, devices: { name: string; latest_upload?: number | null }[]) {
  for (const device of devices) {
    const upload = device.latest_upload ?? 0;
    const seen = seenUploads.get(device.name);
    seenUploads.set(device.name, upload);
    if (seen === undefined || upload <= seen) continue;
    client.invalidateQueries({
      predicate: ({ queryKey: key }) =>
        key[0] === "measurementsSchema" && (key[1] === device.name || (key[1] === "chart" && key[3] === device.name)),
    });
    client.invalidateQueries({ queryKey: ["device-battery", device.name] });
    client.invalidateQueries({ queryKey: ["properties", device.name] }); // it may have measured something new
    client.invalidateQueries({ queryKey: ["device-intervals", device.name] }); // it uploads more often with power
  }
}

/**
 * The devices of the account. With `live`, asked for again every minute while the screen is in view, for screens that
 * show what a device sent (the data sources, the measurements, a device's latest values).
 */
export default function useDevices({ live = false }: { live?: boolean } = {}) {
  const client = useQueryClient();
  const focused = useScreenFocused();
  const query = useQuery({
    queryKey: ["devices"],
    queryFn: () => fetchDevices(),
    // Every minute, or the backoff while the server is unreachable.
    refetchInterval: live && focused ? () => pollInterval(LIVE_DEVICES_POLL_MS) : false,
  });

  useEffect(() => {
    if (query.data) onNewUploads(client, query.data);
  }, [query.data, client]);

  return query;
}
