import { MANUAL_URL } from "@env";
import { DateTime, Duration } from "luxon";

import { getTimeZone } from "./timezone";

import { ManualTheme, withManualTheme } from "@/lib/manualLinks";
import { deviceSchedule, intervalMinutes, missedUploads, ReportedIntervals } from "@/lib/schedule";

import { Maybe } from "@/types";
import { AllDataSourcesResponse, DataSourceListType, DataSourceType, cloudFeedsResponse } from "@/types/api";
import { eachOfTypeFirst, isRepeat, timesInList } from "@/lib/rooms";

export function readableDateTime(date: Maybe<string | Date>, language: string) {
  if (!date) {
    return "";
  }

  // Convert 'date' parameter to a Date object if it is a string
  const dateObject = typeof date === "string" ? new Date(date) : date;

  if (isNaN(dateObject.getTime())) {
    // Invalid Date object, return an empty string or an error message
    return "Invalid Date";
  }

  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false, // Use 24-hour format
  };

  return dateObject.toLocaleString(language, options);
}

export function capitalizeFirstLetter(text: string | undefined) {
  if (text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  return text;
}

export const toLocalDateTime = (unixTime: number | undefined | null): Date | undefined => {
  const timeZone = getTimeZone();

  if (typeof unixTime !== "number" || unixTime <= 0) {
    return undefined;
  }

  try {
    const dateTime = DateTime.fromSeconds(unixTime);

    if (timeZone) {
      const zonedDateTime = dateTime.setZone(timeZone);
      if (!zonedDateTime.isValid) {
        return undefined;
      }
      const jsDate = zonedDateTime.toJSDate();
      return jsDate;
    } else {
      const jsDate = dateTime.toJSDate();
      return jsDate;
    }
  } catch (error) {
    console.error("Error converting unixTime to local date time:", error);
    return undefined;
  }
};

/**
 * Missed uploads of a data source (0 = on time, at most 10), -2 when past its notification threshold, -1 without a
 * valid upload schedule. Counted in scheduled clock times after its latest upload (lib/schedule).
 */
export function checkMissedUpload(item: AllDataSourcesResponse, reported?: ReportedIntervals): number {
  const latestUpload =
    item.latest_upload && item.latest_upload > 0 ? toLocalDateTime(item.latest_upload) : toLocalDateTime(item.activated_at);
  if (!latestUpload) return -1;

  const threshold = item.data_source?.notification_threshold;
  if (threshold && DateTime.now() >= DateTime.fromJSDate(latestUpload).plus(Duration.fromISO(threshold))) return -2;

  const schedule = deviceSchedule(item.data_source?.measurement_schedule, item.data_source?.upload_schedule, reported);
  const uploadMinutes = intervalMinutes(schedule.upload, latestUpload);
  if (!uploadMinutes) return -1;
  const graceMinutes = intervalMinutes(schedule.measurement, latestUpload) ?? 0;
  return (
    missedUploads(
      schedule.upload,
      latestUpload,
      new Date(),
      Math.min(graceMinutes, uploadMinutes),
      10,
      schedule.offsetMinutes
    ) ?? -1
  );
}

export function checkStatus(
  dataSource: DataSourceType,
  oldSource: AllDataSourcesResponse,
  cloudFeedData: cloudFeedsResponse | undefined
) {
  const activated_at = oldSource?.activated_at ?? null;
  if (
    (dataSource.category === "cloud_feed_type" &&
      cloudFeedData?.find(item => item.cloud_feed_type.name === dataSource.item.Name)?.connected) ||
    !(activated_at === null)
  ) {
    return 2;
  }
  return 1;
}

/**
 * The address of a manual page to open in the browser, in the app's language and light or dark mode. A browser
 * sends the phone's language and follows the phone's mode, which can both differ from the app's. The manual server
 * chooses the language from Accept-Language: following its redirects here with the app's language gives the final
 * page (…/<language>/). The redirects drop the query, so `theme` is added to that final page.
 * On any error the original address is used.
 */
export async function manualPageUrl(
  url: string,
  language: string | undefined,
  theme: ManualTheme
): Promise<string> {
  let page = url;
  if (language) {
    try {
      const response = await fetch(url, { headers: { "Accept-Language": language } });
      if (response.ok && response.url) page = response.url;
    } catch {
      // keep the original address
    }
  }
  return withManualTheme(page, theme);
}

export function getManualUrl(dataSource: DataSourceType | undefined) {
  let manualType = "devices";

  if (dataSource?.category === "cloud_feed_type") manualType = "cloud_feeds";
  if (dataSource?.category === "energy_query_type") manualType = "energy_queries";

  return `${MANUAL_URL}/${manualType}/${dataSource?.item.Name}`;
}

export function processDataSource(
  dataSource: DataSourceType,
  data: AllDataSourcesResponse[] | undefined,
  cloudFeedData: cloudFeedsResponse | undefined,
  energyQueryData: AllDataSourcesResponse[] | undefined,
  dataSourceList: DataSourceListType
): AllDataSourcesResponse {
  let connectStatus = 1;

  const oldSource = getOldSource(dataSource, energyQueryData, data);
  if (oldSource) {
    connectStatus = checkStatus(dataSource, oldSource, cloudFeedData);
  }

  //Check if all precedes are completed
  const itemsNotPrecedingCurrent = dataSourceList?.items.filter(otherItem => {
    if (!otherItem.precedes) return false;
    const precedesMatch = otherItem.precedes.some(precede => precede.id === dataSource.id);
    return otherItem.id !== dataSource.id && precedesMatch;
  });

  let allPrecedesDone = true;
  if (itemsNotPrecedingCurrent && itemsNotPrecedingCurrent.length > 0) {
    itemsNotPrecedingCurrent.forEach(otherItem => {
      const otherOldSource = getOldSource(otherItem, energyQueryData, data);
      if (otherOldSource) {
        if (checkStatus(otherItem, otherOldSource, cloudFeedData) === 1) {
          allPrecedesDone = false;
        }
      } else {
        allPrecedesDone = false;
      }
    });
  }

  connectStatus = connectStatus === 2 ? connectStatus : allPrecedesDone ? 0 : 1;

  const newResponse: AllDataSourcesResponse = {
    id: dataSource.id,
    name: oldSource?.name ? oldSource.name : dataSource.item.Name,
    activated_at: oldSource?.activated_at ? oldSource?.activated_at : null,
    type: oldSource?.type ? oldSource?.type : dataSource.item.Name,
    latest_upload: oldSource?.latest_upload,
    room: oldSource?.room,
    data_source: dataSource,
    connected: connectStatus,
  };

  return newResponse;
}

/**
 * The entries of a data source: one for each device of its type in the account (a home can have a module in several
 * rooms), and one for each the campaign still asks for (the type is in its list more than once); otherwise one.
 */
export function processDataSources(
  dataSource: DataSourceType,
  data: AllDataSourcesResponse[] | undefined,
  cloudFeedData: cloudFeedsResponse | undefined,
  energyQueryData: AllDataSourcesResponse[] | undefined,
  dataSourceList: DataSourceListType
): AllDataSourcesResponse[] {
  if (isRepeat(dataSource, dataSourceList?.items)) return []; // the first of this type has the entries of all
  const wanted = timesInList(dataSource, dataSourceList?.items);
  const lists = dataSource.category === "device_type" ? eachOfTypeFirst(data, dataSource.item.Name, wanted) : [];
  return (lists.length ? lists : [data]).map(list =>
    processDataSource(dataSource, list, cloudFeedData, energyQueryData, dataSourceList)
  );
}

function getOldSource(
  dataSource: DataSourceType,
  energyQueryData: AllDataSourcesResponse[] | undefined,
  data: AllDataSourcesResponse[] | undefined
) {
  let oldSource: AllDataSourcesResponse | undefined;
  if (dataSource.category === "energy_query_type") {
    oldSource = energyQueryData?.find(item => item.type === dataSource.item.Name);
  } else {
    oldSource = data?.find(item => item.type === dataSource.item.Name);
  }
  return oldSource;
}
