import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Button, makeStyles, useTheme, Text } from "@rneui/themed";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";

import RefreshStatus from "@/components/common/RefreshStatus";
import RoomPicker from "@/components/common/RoomPicker";
import Box from "@/components/elements/Box";
import useRemoteCharts from "@/hooks/charts/useRemoteCharts";
import useDeviceBattery from "@/hooks/device/useDeviceBattery";
import useDeviceIntervals from "@/hooks/device/useDeviceIntervals";
import useDevices from "@/hooks/device/useDevices";
import useEnergyQuery from "@/hooks/energyquery/useEnergyQuery";
import usePropertyLabels from "@/hooks/propertylabels/usePropertyLabels";
import useTranslation from "@/hooks/translation/useTranslation";
import useMeasurements from "@/hooks/upload/useMeasurements";
import useBatteryText from "@/hooks/useBatteryText";
import useIntervalText from "@/hooks/useIntervalText";
import useNow from "@/hooks/useNow";
import usePullToRefresh, { showsFetching } from "@/hooks/usePullToRefresh";
import { catalogOf, mergeCatalogs, valueText } from "@/lib/charts/catalog";
import {
  deviceSchedule,
  formatInterval,
  intervalMinutes,
  missedUploads,
  nextUploadAfter,
  retryWaits,
} from "@/lib/schedule";
import { screenRows, TAU } from "@/lib/units/rows";
import { formatValue, splitPropertyName } from "@/lib/units/units";
import { HomeStackParamList } from "@/types/navigation";
import { readableDateTime, toLocalDateTime } from "@/utils/tools";

type UploadedDataScreenProps = NativeStackScreenProps<HomeStackParamList, "UploadedDataScreen">;

/** For a device: look this far back for its latest measurements. */
const DEVICE_DAYS = 2;

/**
 * What the server holds of an energy query or a device, read back from the server: per property its
 * display name, the latest value as the server holds it (after rounding in the app) and the unit; for
 * an energy query when it was sent, for a device when the latest measurement was taken. Derived values
 * (τ = C/H) and the order come from lib/units/rows.
 */
/** Names for properties the server may have no label for (older servers, or no seed). */
const FALLBACK_LABELS: Record<string, string> = {
  [TAU]: "screens.home_stack.uploaded_screen.thermal_inertia",
  device_timezone__tmz: "screens.home_stack.uploaded_screen.time_zone",
};

export default function UploadedDataScreen({ navigation, route }: UploadedDataScreenProps) {
  const { source, name, uploadSchedule, measurementSchedule } = route.params;
  const isDevice = source === "device";
  // The latest upload as the server has it now (asked for every minute while this screen is open; a new upload also
  // fetches the measurements again, see hooks/device/useDevices), else as it was when the screen was opened.
  const devicesQuery = useDevices({ live: isDevice });
  const device = isDevice ? devicesQuery.data?.find(d => d.name === name) : undefined;
  const latestUpload = device?.latest_upload ?? route.params.latestUpload;
  // "Next upload at" and "late" move on with the clock.
  useNow();
  const [options] = useState(() =>
    isDevice ? { start: dayjs().subtract(DEVICE_DAYS, "d").format("YYYY-MM-DD HH:mm:ss.SSS") } : {}
  );
  const energyQuery = useEnergyQuery(isDevice ? "" : name);
  const { data: query } = energyQuery;
  const measurementsQuery = useMeasurements(name, source, options);
  const { data: measurements, isLoading } = measurementsQuery;
  const { theme } = useTheme();
  const { t, resolvedLanguage } = useTranslation();
  const style = useStyles();
  const locale = resolvedLanguage === "nl-NL" ? "nl-NL" : "en-US";
  const { data: labels } = usePropertyLabels(locale);
  // Names and the meaning of categories as the firmware defines them, the same as in the charts.
  const chartsQuery = useRemoteCharts(device?.type);
  const catalog = useMemo(() => mergeCatalogs([chartsQuery.data]), [chartsQuery.data]);
  const words = {
    yes: t("screens.home_stack.uploaded_screen.yes") as string,
    no: t("screens.home_stack.uploaded_screen.no") as string,
  };

  const rows = useMemo(() => screenRows(measurements ?? []), [measurements]);
  const latest = rows.length ? Math.max(...rows.map(m => m.time)) : undefined;
  const when = isDevice ? latest : query?.activated_at ?? latest;
  const subtitle = isDevice ? "latest_at" : "sent_at";
  // A device may measure more often than it uploads: what it measured after its latest upload is still on the device.
  const sentAt = isDevice && latestUpload && latestUpload > 0 ? toLocalDateTime(latestUpload) : undefined;
  const { data: reported } = useDeviceIntervals(name, isDevice);
  const schedule = deviceSchedule(measurementSchedule, uploadSchedule, reported);
  const nextAt = sentAt ? nextUploadAfter(schedule.upload, sentAt, schedule.offsetMinutes) : undefined;
  const intervalText = useIntervalText()(schedule.measurement, schedule.upload);
  const clock = (d: Date) => d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const lateText = useLateText(schedule, sentAt, clock);
  const batteryQuery = useDeviceBattery(name, isDevice);
  const { data: battery } = batteryQuery;
  const batteryText = useBatteryText()(battery);

  const { refreshing, onRefresh } = usePullToRefresh(() =>
    Promise.all(
      isDevice
        ? [
            devicesQuery.refetch(),
            measurementsQuery.refetch(),
            batteryQuery.refetch(),
            ...(device?.type ? [chartsQuery.refetch()] : []),
          ]
        : [energyQuery.refetch(), measurementsQuery.refetch()]
    )
  );
  const fetching =
    refreshing ||
    showsFetching(measurementsQuery.isFetching, measurementsQuery.dataUpdatedAt) ||
    (isDevice && showsFetching(devicesQuery.isFetching, devicesQuery.dataUpdatedAt));

  return (
    <Box padded style={{ flex: 1 }}>
      <RefreshStatus
        fetching={fetching}
        updatedAt={measurementsQuery.dataUpdatedAt}
        failed={measurementsQuery.isError && measurementsQuery.errorUpdatedAt > measurementsQuery.dataUpdatedAt}
      />
      <ScrollView
        style={style.list}
        refreshControl={
          <RefreshControl
            refreshing={fetching}
            onRefresh={onRefresh}
            tintColor={theme.colors.tint}
            colors={[theme.colors.primary]}
          />
        }
      >
        <Text style={style.subtitle}>
          {when
            ? t(`screens.home_stack.uploaded_screen.${subtitle}`, {
                date: readableDateTime(toLocalDateTime(when), locale),
              })
            : ""}
        </Text>
        {isDevice ? <RoomPicker deviceName={name} /> : null}
        {sentAt ? (
          <Text style={style.subtitle} testID="uploaded-schedule">
            {t(
              nextAt && nextAt.getTime() > Date.now()
                ? "screens.home_stack.uploaded_screen.sent_next"
                : "screens.home_stack.uploaded_screen.sent_only",
              {
                sent: readableDateTime(sentAt, locale),
                next: nextAt ? clock(nextAt) : "",
              }
            )}
            {intervalText ? `\n${intervalText}` : ""}
          </Text>
        ) : null}
        {lateText ? (
          <Text style={[style.subtitle, { color: theme.colors.warning }]} testID="uploaded-late">
            {lateText}
          </Text>
        ) : null}
        {batteryText ? (
          <Text
            style={[style.subtitle, batteryText.warn ? { color: theme.colors.warning } : null]}
            testID="uploaded-battery"
          >
            {batteryText.text}
          </Text>
        ) : null}
        {isLoading ? (
          <ActivityIndicator color={theme.colors.tint} style={{ marginTop: theme.spacing.lg }} />
        ) : rows.length === 0 ? (
          <Text style={style.empty}>
            {t(isDevice ? "screens.home_stack.uploaded_screen.empty_device" : "screens.home_stack.uploaded_screen.empty")}
          </Text>
        ) : (
          rows.map(m => {
            const { name: propertyName, suffix } = splitPropertyName(m.property.name);
            const { names, values } = catalogOf(m.property.name, catalog);
            return (
              <View key={m.property.name} style={style.row} testID="uploaded-property">
                <Text style={style.name}>
                  {labels?.[m.property.name] ??
                    names?.[locale] ??
                    (FALLBACK_LABELS[m.property.name] ? t(FALLBACK_LABELS[m.property.name]) : propertyName)}
                </Text>
                <Text style={style.value}>{valueText(values, m.value, locale) ?? formatValue(m.value, suffix, locale, words)}</Text>
              </View>
            );
          })
        )}
      </ScrollView>
      <Box style={{ flexDirection: "row", marginTop: 16, width: "100%" }}>
        <Button
          containerStyle={{ flex: 1 }}
          title={t("screens.home_stack.uploaded_screen.back_button") as string}
          type="outline"
          onPress={() => navigation.navigate("HomeScreen")}
          icon={{ name: "arrow-back-circle-outline", type: "ionicon", color: theme.colors.tint }}
        />
      </Box>
    </Box>
  );
}

/**
 * After a missed upload: when data can be expected again (app TODO #late). The firmware's retry rule: on battery a new
 * try after 1, 2, 4, 8 ... measurement rounds, and in any case at the next scheduled upload; on mains every round.
 * Then it sends what it kept. Undefined while the device is on schedule.
 */
function useLateText(
  schedule: ReturnType<typeof deviceSchedule>,
  sentAt: Date | undefined,
  clock: (d: Date) => string
): string | undefined {
  const { t } = useTranslation();
  if (!sentAt || !schedule.upload) return undefined;
  const measure = intervalMinutes(schedule.measurement, sentAt);
  const upload = intervalMinutes(schedule.upload, sentAt);
  if (!measure || !upload || measure >= upload) return undefined;
  const now = new Date();
  const grace = Math.min(measure, upload);
  const missed = missedUploads(schedule.upload, sentAt, now, grace, 10, schedule.offsetMinutes);
  if (!missed) return undefined;
  // The next scheduled upload from now on: the module tries then in any case.
  const next = nextUploadAfter(schedule.upload, now, schedule.offsetMinutes);
  if (!next) return undefined;
  const deadline = new Date(next.getTime() + grace * 60000);
  const words = {
    minutes: (count: number) => t("screens.device_overview.device_list.device_info.interval_minutes", { count }) as string,
    hours: (count: number) => t("screens.device_overview.device_list.device_info.interval_hours", { count }) as string,
    days: (count: number) => t("screens.device_overview.device_list.device_info.interval_days", { count }) as string,
  };
  const waits = retryWaits(measure, upload).map(w => formatInterval(w, words));
  const and = t("screens.home_stack.uploaded_screen.and") as string;
  const retries = waits.length > 1 ? `${waits.slice(0, -1).join(", ")} ${and} ${waits[waits.length - 1]}` : waits[0];
  return t(retries ? "screens.home_stack.uploaded_screen.late_expect" : "screens.home_stack.uploaded_screen.late_expect_slot", {
    retries,
    measure: formatInterval(measure, words),
    next: clock(next),
    deadline: clock(deadline),
  }) as string;
}

const useStyles = makeStyles(theme => ({
  subtitle: {
    textAlign: "center",
    alignSelf: "center",
    fontSize: 13,
    color: theme.colors.grey2,
    marginBottom: theme.spacing.md,
  },
  empty: {
    textAlign: "center",
    marginTop: theme.spacing.lg,
  },
  list: {
    flex: 1,
    width: "100%",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.grey4,
  },
  name: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  value: {
    fontWeight: "bold",
    textAlign: "right",
  },
}));
