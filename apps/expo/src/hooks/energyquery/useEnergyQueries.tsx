import { useQuery } from "@tanstack/react-query";

import { fetchEnergyQueries } from "@/api/energyquery";

/**
 * Answered energy queries do not age: an answer stays true until someone changes it. So no refresh by time, on
 * focus or on reconnect; fetched again only after sending an answer (usePostEnergyQuery invalidates), on a pull
 * down (refetch), or when the saved cache is too old to restore (QUERY_CACHE_MAX_AGE_MS).
 */
export default function useEnergyQueries() {
  return useQuery({
    queryKey: ["energy_queries"],
    queryFn: () => fetchEnergyQueries(),
    staleTime: Infinity,
  });
}
