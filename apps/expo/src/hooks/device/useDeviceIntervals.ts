import { useQuery } from "@tanstack/react-query";

import { fetchDeviceMeasurements, fetchDeviceProperties } from "@/api/device";
import { ReportedIntervals } from "@/lib/schedule";

/** The properties in which the firmware reports its own intervals (generic firmware #batch), whenever they change. */
const PROPERTIES: Record<keyof ReportedIntervals, string> = {
  measureS: "measurement_interval__s",
  uploadS: "upload_interval__s",
  offsetS: "upload_offset__s",
};

/**
 * They change with new firmware and when power from outside comes or goes (every round with power, every few hours on
 * battery). A new upload refreshes them (onNewUploads); this is for the first look after opening the app.
 */
export const DEVICE_INTERVALS_STALE_TIME_MS = 10 * 60 * 1000;

/**
 * The intervals a device last reported itself: per property its latest value, over all time (the device sends them
 * only when they change). Empty for older firmware; then the data source type's schedules apply.
 */
export async function fetchDeviceIntervals(deviceName: string): Promise<ReportedIntervals> {
  const properties = await fetchDeviceProperties(deviceName);
  const reported: ReportedIntervals = {};
  await Promise.all(
    (Object.keys(PROPERTIES) as (keyof ReportedIntervals)[]).map(async key => {
      const id = properties.find(p => p.name === PROPERTIES[key])?.id;
      if (id === undefined) return;
      const measurements = await fetchDeviceMeasurements(deviceName, { property: id });
      const latest = measurements.reduce<(typeof measurements)[number] | undefined>(
        (best, m) => (!best || m.time > best.time ? m : best),
        undefined
      );
      const value = latest ? Number(latest.value) : NaN;
      if (Number.isFinite(value)) reported[key] = value;
    })
  );
  return reported;
}

export default function useDeviceIntervals(deviceName: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["device-intervals", deviceName],
    queryFn: () => fetchDeviceIntervals(deviceName as string),
    enabled: enabled && !!deviceName,
    staleTime: DEVICE_INTERVALS_STALE_TIME_MS,
    retry: 1,
  });
}
