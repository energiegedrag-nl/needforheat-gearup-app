import { makeStyles, Text, useTheme } from "@rneui/themed";
import { format, isSameDay } from "date-fns";
import { enUS, nl } from "date-fns/locale";
import { View } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import MaterialIcon from "react-native-vector-icons/MaterialIcons";

import useTranslation from "@/hooks/translation/useTranslation";
import { BatteryStatus, batteryAmount, batteryNeedsAttention } from "@/lib/battery";
import { formatInterval, intervalKind, intervalMinutes } from "@/lib/schedule";

const KEY = "screens.device_overview.device_list.device_info";
const ICON_SIZE = 15;

type StatusRowProps = {
  sentAt?: Date; // latest upload
  measurementSchedule?: string | null;
  uploadSchedule?: string | null;
  battery?: BatteryStatus;
};

/** Ionicons like the device's own screen icons: cloud with a tick (sent), battery bars, the plug while charging. */
function batteryIcon(status: BatteryStatus): string {
  if (status.level === "usb") return "battery-charging-outline";
  if (status.level === "ok") return "battery-full-outline";
  if (status.level === "day") return "battery-half-outline";
  return "battery-dead-outline";
}

/**
 * One compact row of icons with short values, read as a sentence: measures every 10 min (ruler), sends every 3 hours
 * (cloud up), last sent 09:00 (cloud with a tick), battery ±4 d. The ruler means "measuring" here and on the device's
 * screen (Material Symbols "straighten", next to the time of the latest measurement).
 * With a day or less of battery left, a short line with what to do follows (orange). The full sentences stay
 * available to screen readers.
 */
export default function StatusRow({ sentAt, measurementSchedule, uploadSchedule, battery }: StatusRowProps) {
  const { t, resolvedLanguage } = useTranslation();
  const { theme } = useTheme();
  const style = useStyles();
  const locale = resolvedLanguage === "nl-NL" ? nl : enUS;

  const now = new Date();
  const sentText = sentAt
    ? format(
        sentAt,
        isSameDay(sentAt, now) ? "HH:mm" : now.getTime() - sentAt.getTime() < 6 * 86400000 ? "cccccc HH:mm" : "d MMM HH:mm",
        { locale }
      )
    : undefined;

  const words = {
    minutes: (count: number) => t(`${KEY}.interval_minutes`, { count }) as string,
    hours: (count: number) => t(`${KEY}.interval_hours`, { count }) as string,
    days: (count: number) => t(`${KEY}.interval_days`, { count }) as string,
  };
  const measure = intervalMinutes(measurementSchedule);
  const upload = intervalMinutes(uploadSchedule);
  const kind = intervalKind(measure, upload);

  let batteryText: string | undefined;
  if (battery && battery.hours !== undefined) {
    const { unit, count } = batteryAmount(battery.hours);
    batteryText = t(`${KEY}.battery_short_${unit}`, { count }) as string;
  }
  const warn = batteryNeedsAttention(battery);
  const batteryColor = warn ? theme.colors.warning : theme.colors.grey2;

  const accessible = [
    sentAt ? (t(`${KEY}.sent`, { date: format(sentAt, "PPPp", { locale }) }) as string) : "",
    kind && upload
      ? (t(`${KEY}.interval_${kind}`, {
          measure: measure ? formatInterval(measure, words) : "",
          upload: formatInterval(upload, words),
        }) as string)
      : "",
    battery && battery.hours !== undefined
      ? (t(`${KEY}.${warn ? "battery_warn" : "battery_left"}${battery.batteryBase ? "_bbase" : ""}`, {
          amount: t(`${KEY}.battery_${batteryAmount(battery.hours).unit}`, { count: batteryAmount(battery.hours).count }),
        }) as string)
      : battery?.charging
      ? (t(`${KEY}.battery_charging_bbase`) as string)
      : "",
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <View accessible accessibilityLabel={accessible} testID="device-status-row">
      <View style={style.row}>
        {kind && measure ? (
          <View style={style.item} testID="device-intervals">
            <MaterialIcon name="straighten" size={ICON_SIZE + 2} color={theme.colors.grey2} />
            <Text style={style.text}>{formatInterval(measure, words)}</Text>
          </View>
        ) : null}
        {kind && upload ? (
          <View style={style.item} testID={measure ? undefined : "device-intervals"}>
            <Icon name="cloud-upload-outline" size={ICON_SIZE} color={theme.colors.grey2} />
            <Text style={style.text}>{formatInterval(upload, words)}</Text>
          </View>
        ) : null}
        {sentText ? (
          <View style={style.item}>
            <Icon name="cloud-done-outline" size={ICON_SIZE} color={theme.colors.grey2} />
            <Text style={style.text}>{sentText}</Text>
          </View>
        ) : null}
        {battery && (batteryText || battery.level === "usb") ? (
          <View style={style.item} testID="device-battery">
            <Icon name={batteryIcon(battery)} size={ICON_SIZE + 2} color={batteryColor} />
            {batteryText ? <Text style={[style.text, { color: batteryColor }]}>{batteryText}</Text> : null}
            {battery.batteryBase ? <Text style={[style.text, style.tag, { color: batteryColor }]}>AAA</Text> : null}
          </View>
        ) : null}
      </View>
      {warn ? (
        <Text style={[style.text, { color: theme.colors.warning }]} testID="device-battery-action">
          {t(`${KEY}.battery_action${battery?.batteryBase ? "_bbase" : ""}`) as string}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(theme => ({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 4,
    marginRight: 24,
    columnGap: 12,
    rowGap: 2,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 3,
  },
  text: {
    fontSize: 13,
    color: theme.colors.grey2,
  },
  tag: {
    fontSize: 11,
    fontWeight: "600",
  },
}));
