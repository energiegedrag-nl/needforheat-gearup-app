import useTranslation from "@/hooks/translation/useTranslation";
import { BatteryStatus, batteryAmount, batteryNeedsAttention } from "@/lib/battery";

const KEY = "screens.device_overview.device_list.device_info";

/**
 * One line about a device's battery for the device list: how long it lasts, or what to do when a day or less is left
 * (with a BatteryBASE: new AAA cells, else USB). Undefined when there is nothing to say (no battery, or on USB).
 */
export default function useBatteryText() {
  const { t } = useTranslation();
  const amount = (hours: number) => {
    const { unit, count } = batteryAmount(hours);
    return t(`${KEY}.battery_${unit}`, { count }) as string;
  };

  return (status: BatteryStatus | undefined): { text: string; warn: boolean } | undefined => {
    if (!status) return undefined;
    if (status.level === "usb") {
      return status.charging ? { text: t(`${KEY}.battery_charging_bbase`) as string, warn: false } : undefined;
    }
    if (status.hours === undefined) return undefined;
    const warn = batteryNeedsAttention(status);
    const kind = warn ? "battery_warn" : "battery_left";
    return {
      text: t(`${KEY}.${kind}${status.batteryBase ? "_bbase" : ""}`, { amount: amount(status.hours) }) as string,
      warn,
    };
  };
}
