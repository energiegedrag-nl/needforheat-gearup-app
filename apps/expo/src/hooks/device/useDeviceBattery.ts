import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";

import { fetchDeviceMeasurements, fetchDeviceProperties } from "@/api/device";
import { BATTERY_PROPERTIES, BatteryInput, BatteryStatus, batteryStatus } from "@/lib/battery";

/** The firmware sends its battery values in every round; look back this far (a device may upload once a day). */
const LOOK_BACK_HOURS = 30;

/** The battery changes slowly and arrives with each upload: refresh at most every 15 minutes. */
export const DEVICE_BATTERY_STALE_TIME_MS = 15 * 60 * 1000;

/**
 * A device's battery state from its latest battery measurements (lib/battery). Undefined when the device does not
 * report a battery.
 */
export async function fetchDeviceBattery(deviceName: string): Promise<BatteryStatus | undefined> {
  const properties = await fetchDeviceProperties(deviceName);
  const start = dayjs().subtract(LOOK_BACK_HOURS, "h").format("YYYY-MM-DD HH:mm:ss.SSS");
  const latest: BatteryInput = {};
  await Promise.all(
    (Object.keys(BATTERY_PROPERTIES) as (keyof typeof BATTERY_PROPERTIES)[]).map(async key => {
      const id = properties.find(p => p.name === BATTERY_PROPERTIES[key])?.id;
      if (id === undefined) return;
      const measurements = await fetchDeviceMeasurements(deviceName, { property: id, start });
      for (const m of measurements) {
        const value = Number(m.value);
        if (!Number.isFinite(value)) continue;
        if (!latest[key] || m.time > (latest[key]?.time ?? 0)) latest[key] = { time: m.time, value };
      }
    })
  );
  return batteryStatus(latest);
}

export default function useDeviceBattery(deviceName: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["device-battery", deviceName],
    queryFn: () => fetchDeviceBattery(deviceName as string),
    enabled: enabled && !!deviceName,
    staleTime: DEVICE_BATTERY_STALE_TIME_MS,
    retry: 1,
  });
}
