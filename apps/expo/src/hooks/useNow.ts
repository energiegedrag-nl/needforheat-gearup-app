import { useEffect, useState } from "react";
import { AppState } from "react-native";

import useScreenFocused from "./useScreenFocused";

/**
 * The current time (ms), moved on every `everyMs` while the screen is in view and the app in the foreground, and at
 * once when the screen comes into view or the app comes back. For what depends on "now" on a screen that stays open:
 * the "not received yet" line in a chart, "next upload at", "late". Outside a navigator the screen counts as in view.
 */
export default function useNow(everyMs = 60_000): number {
  const focused = useScreenFocused();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!focused) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") setNow(Date.now());
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [focused, everyMs]);

  return now;
}
