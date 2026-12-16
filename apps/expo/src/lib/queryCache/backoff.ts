import { isServerUnreachable, serverBackoffMs } from "./policy";

/**
 * Failures in a row to reach the server, over all requests together (when the server is down, every request
 * fails), and when the last one was. Fed by the QueryCache's onError and onSuccess (providers/index.tsx).
 */
let failuresInARow = 0;
let lastFailureAt = 0;

export function noteServerResult(ok: boolean, error?: unknown): void {
  if (ok) {
    failuresInARow = 0;
    lastFailureAt = 0;
  } else if (isServerUnreachable(error)) {
    failuresInARow++;
    lastFailureAt = Date.now();
  }
}

/** Still waiting after the last failure: no refresh by itself (on focus, on mount, by interval). */
export function inServerBackoff(now = Date.now()): boolean {
  return failuresInARow > 0 && now < lastFailureAt + serverBackoffMs(failuresInARow);
}

/** The interval for a polling query: its normal interval, or the backoff when the server is unreachable. */
export function pollInterval(normal_ms: number): number {
  return failuresInARow > 0 ? Math.max(normal_ms, serverBackoffMs(failuresInARow)) : normal_ms;
}
