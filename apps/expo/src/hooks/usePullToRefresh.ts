import { useCallback, useState } from "react";

import { STALE_TIME_MS } from "@/lib/queryCache/policy";

/**
 * Whether a fetch is worth showing ("Bijwerken…", the spinner at the top): the data on screen was stale (older than
 * STALE_TIME_MS, or none yet). Not the once-a-minute check of a screen that stays open (useDevices({ live: true })):
 * that would make the spinner flash every minute.
 */
export function showsFetching(isFetching: boolean, updatedAt: number, now = Date.now()): boolean {
  return isFetching && (!updatedAt || now - updatedAt > STALE_TIME_MS);
}

/**
 * Pull down to refresh: `refreshing` stays on from the pull until everything `refresh` fetches has arrived, also when
 * that data was fresh. `onRefresh` goes to the RefreshControl.
 */
export default function usePullToRefresh(refresh: () => Promise<unknown> | unknown) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch {
      // shown by the queries themselves (RefreshStatus "failed")
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);
  return { refreshing, onRefresh };
}
