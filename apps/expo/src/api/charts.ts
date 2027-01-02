import { API_URL, MANUAL_URL } from "@env";
import { URLSearchParams } from "react-native-url-polyfill";
import { z } from "zod";

import { FETCH_HEADERS } from "@/constants";
import { measurementsSchema } from "@/types/api";
import { handleRequestErrors } from "@/utils/handleRequestErrors";

/** A bucket the server aggregated (GET /device/{name}/measurements?aggregate=…, needforheat-server-api). */
const bucketSchema = z.object({
  property_id: z.number(),
  time: z.number(),
  end: z.number(),
  n: z.number(),
  mean: z.number().optional().nullable(),
  min: z.number().optional().nullable(),
  max: z.number().optional().nullable(),
  last: z.string(),
  last_time: z.number(),
});

export type MeasurementBucket = z.infer<typeof bucketSchema>;

export type ChartMeasurements =
  | { aggregated: false; measurements: z.infer<typeof measurementsSchema> }
  | { aggregated: true; buckets: MeasurementBucket[] };

/**
 * Measurements of one property of a device for a chart. With `aggregate` the server returns a mean, min, max and
 * last value per bucket; a server that does not know `aggregate` yet returns the measurements themselves, which
 * the chart then aggregates.
 */
export async function fetchChartMeasurements(
  deviceName: string,
  options: { property?: number; start?: string; end?: string; aggregate?: string; tz?: string }
): Promise<ChartMeasurements> {
  const args = Object.entries(options)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => [key, String(value)] as [string, string]);
  const url = `${API_URL}/device/${deviceName}/measurements?${new URLSearchParams(args).toString()}`;
  const response = await handleRequestErrors(await fetch(url, { ...(await FETCH_HEADERS()) }));
  const json = await response.json();
  if (Array.isArray(json) && json.length > 0 && typeof json[0] === "object" && json[0] && "last_time" in json[0]) {
    return { aggregated: true, buckets: z.array(bucketSchema).parse(json) };
  }
  return { aggregated: false, measurements: measurementsSchema.parse(json) };
}

const namesSchema = z.record(z.string());

/** charts.json of a device type (needforheat-manual-server, docs/device-repo-manuals.md). */
export const remoteChartsSchema = z.object({
  properties: z
    .array(
      z.object({
        match: z.string(),
        level: z.enum(["main", "more", "diagnostic"]),
        chart: z.string().optional(),
        below: z.boolean().optional(),
        names: namesSchema.optional(),
        values: z.record(namesSchema).optional(),
      })
    )
    .default([]),
  charts: z.record(namesSchema).optional(),
});

export type RemoteCharts = z.infer<typeof remoteChartsSchema>;

/**
 * Which measurements of a device type are main or diagnostic, and their names, as the firmware repository or the
 * campaign says (served with the manuals). Undefined when there is none or it can not be read: the app then uses
 * its built-in catalog.
 */
export async function fetchRemoteCharts(deviceType: string): Promise<RemoteCharts | undefined> {
  try {
    const response = await fetch(`${MANUAL_URL}/devices/${encodeURIComponent(deviceType)}/charts.json`);
    if (!response.ok) return undefined;
    const parsed = remoteChartsSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
