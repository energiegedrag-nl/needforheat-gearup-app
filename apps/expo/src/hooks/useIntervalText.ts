import useTranslation from "@/hooks/translation/useTranslation";
import { formatInterval, intervalKind, intervalMinutes } from "@/lib/schedule";

const KEY = "screens.device_overview.device_list.device_info";

/**
 * "Meet elke 10 min, verstuurt elke 3 uur": the measurement and upload interval of a data source in words,
 * from the schedules the server gives. Undefined when the upload schedule is unknown.
 */
export default function useIntervalText() {
  const { t } = useTranslation();
  const words = {
    minutes: (count: number) => t(`${KEY}.interval_minutes`, { count }) as string,
    hours: (count: number) => t(`${KEY}.interval_hours`, { count }) as string,
    days: (count: number) => t(`${KEY}.interval_days`, { count }) as string,
  };

  return (measurementSchedule?: string | null, uploadSchedule?: string | null): string | undefined => {
    const measure = intervalMinutes(measurementSchedule);
    const upload = intervalMinutes(uploadSchedule);
    const kind = intervalKind(measure, upload);
    if (!kind || !upload) return undefined;
    return t(`${KEY}.interval_${kind}`, {
      measure: measure ? formatInterval(measure, words) : "",
      upload: formatInterval(upload, words),
    }) as string;
  };
}
