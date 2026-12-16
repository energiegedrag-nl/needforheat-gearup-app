/**
 * Which server data the app keeps on the phone between starts, and for how long ("stale-while-revalidate": show
 * the last known data at once, fetch new data in the background and say so on screen).
 *
 * Kept: the account with its campaign and data sources, the devices, the energy queries and the cloud feeds; that is
 * what the home screen needs. Not kept: API keys (such as the EP-online key, which must not be stored), Wi-Fi
 * networks, and measurements (large, and fetched per screen anyway).
 *
 * This file has no imports, so it also runs directly under Node.
 */

export const QUERY_CACHE_VERSION = 1;
/** Older than this, a saved cache is not shown at all (the screen then waits for the server). */
export const QUERY_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/**
 * Data older than this is refreshed when a screen shows it or the app comes back to the foreground. Five minutes:
 * devices upload every 10 minutes or less often (their upload schedule), so newer data is likely only after that;
 * going back and forth between screens does not fetch again.
 */
export const STALE_TIME_MS = 5 * 60 * 1000;

/**
 * Server unreachable (no network answer, or a 5xx such as a 502 while the server restarts): wait longer after each
 * failure in a row before asking again by itself, as the living room module does with its uploads: 1, 2, 4, 8 ...
 * minutes, at most 30. A pull down still asks at once; the first success ends the backoff.
 */
export const SERVER_BACKOFF_BASE_MS = 60 * 1000;
export const SERVER_BACKOFF_MAX_MS = 30 * 60 * 1000;

/** How long to wait after this many failures in a row (0: no backoff). */
export function serverBackoffMs(failuresInARow: number): number {
  if (failuresInARow <= 0) return 0;
  return Math.min(SERVER_BACKOFF_BASE_MS * 2 ** (failuresInARow - 1), SERVER_BACKOFF_MAX_MS);
}

/** An error that says the server cannot be reached (and not that a request was wrong: a 4xx). */
export function isServerUnreachable(error: unknown): boolean {
  if (error instanceof TypeError) return true; // fetch: "Network request failed"
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && status >= 500;
}

const PERSISTED_KEYS = ["user", "devices", "energy_queries", "cloud-feeds", "manual-names"];
/** Names of data sources from the manual server: they hardly change. */
export const MANUAL_NAMES_STALE_TIME_MS = 24 * 60 * 60 * 1000;

export function shouldPersistQuery(queryKey: readonly unknown[], status: string): boolean {
  return status === "success" && typeof queryKey[0] === "string" && PERSISTED_KEYS.includes(queryKey[0]);
}

export type SavedQueryCache = { version: number; savedAt: number; state: unknown };

/** A saved cache that may be restored: same format version and not too old. */
export function isUsableQueryCache(saved: unknown, now: number): saved is SavedQueryCache {
  const s = saved as Partial<SavedQueryCache> | null;
  return (
    !!s &&
    s.version === QUERY_CACHE_VERSION &&
    typeof s.savedAt === "number" &&
    now - s.savedAt >= 0 &&
    now - s.savedAt <= QUERY_CACHE_MAX_AGE_MS &&
    s.state !== undefined
  );
}

/** "14:32" today, "di 14:32" this week, else "12-11 14:32" (local time). */
export function formatUpdatedAt(updatedAt: number, now: number, weekdays: string[]): string {
  const d = new Date(updatedAt);
  const n = new Date(now);
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (d.toDateString() === n.toDateString()) return time;
  if (now - updatedAt < 6 * 24 * 60 * 60 * 1000) return `${weekdays[d.getDay()]} ${time}`;
  return `${d.getDate()}-${d.getMonth() + 1} ${time}`;
}
