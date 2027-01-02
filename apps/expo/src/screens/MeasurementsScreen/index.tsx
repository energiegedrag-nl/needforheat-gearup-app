/* eslint-disable @typescript-eslint/ban-ts-comment */
import { BottomSheetModalMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import { Text, makeStyles, useTheme } from "@rneui/themed";
import * as SecureStore from "expo-secure-store";
import { useContext, useEffect, useRef, useState } from "react";
import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

import RefreshStatus from "@/components/common/RefreshStatus";
import StatusIndicator from "@/components/common/StatusIndicator";
import DeviceBottomSheet from "@/components/common/bottomSheets/DeviceBottomSheet";
import ChartCard from "@/components/charts/ChartCard";
import PeriodBar from "@/components/charts/PeriodBar";
import Box from "@/components/elements/Box";
import Screen from "@/components/elements/Screen";
import useDevices from "@/hooks/device/useDevices";
import useTranslation from "@/hooks/translation/useTranslation";
import useNow from "@/hooks/useNow";
import usePullToRefresh, { showsFetching } from "@/hooks/usePullToRefresh";
import { UserContext } from "@/providers/UserProvider";
import useChartSources from "@/hooks/charts/useChartSources";
import { LEVELS, Level } from "@/lib/charts/catalog";
import { selectDevice } from "@/lib/charts/selectDevice";
import { MANUAL_NAMES_STALE_TIME_MS } from "@/lib/queryCache/policy";
import { PERIOD_UNITS, Period, PeriodUnit, defaultPeriodUnit, isCurrent, periodAt } from "@/lib/charts/periods";
import { DataSourceType } from "@/types/api";
import { getTimeZone } from "@/utils/timezone";
import { deviceSuffix, withSuffix } from "@/lib/rooms";
import { capitalizeFirstLetter, getManualUrl } from "@/utils/tools";

export default function MeasurementsScreen() {
  const styles = useStyles();
  const { theme } = useTheme();
  const { t, resolvedLanguage } = useTranslation();
  const { isLoading } = useContext(UserContext);
  const { user } = useContext(UserContext);

  const deviceBottomSheetRef = useRef<BottomSheetModalMethods>(null);

  // Asked for again every minute while in view: a new upload then fetches the charts again (hooks/device/useDevices).
  const devicesQuery = useDevices({ live: true });
  const { data: devices } = devicesQuery;
  const queryClient = useQueryClient();
  // Measurements are fetched per chart; refreshing shows here as for the home screen.
  const fetchingMeasurements = useIsFetching(["measurementsSchema"]) > 0;
  const { refreshing, onRefresh } = usePullToRefresh(() =>
    Promise.all([
      devicesQuery.refetch(),
      // What a device measures: right after pairing the list was still almost empty, and without it there is no chart.
      queryClient.refetchQueries(["properties"], { type: "active" }),
      queryClient.refetchQueries(["measurementsSchema"], { type: "active" }),
      // The names and the meaning of categories, as the firmware defines them (charts.json).
      queryClient.refetchQueries(["remoteCharts"], { type: "active" }),
    ])
  );
  const isFetchingAny =
    refreshing || fetchingMeasurements || showsFetching(devicesQuery.isFetching, devicesQuery.dataUpdatedAt);
  const [deviceIdentifierName, setDeviceIdentifierName] = useState<string | undefined>();

  const [displayName, setDisplayName] = useState<string | null>(null);

  const hasMultipleDevices = (devices?.length ?? 0) > 1;

  let foundDataSource;
  if (user?.campaign?.data_source_list) {
    foundDataSource = user?.campaign.data_source_list?.items.find(data_source => {
      return devices && devices[0] && devices[0].type && data_source.item.Name === devices[0].type;
    });
  }

  const CompleteURL = devices && devices.length > 0 ? getManualUrl(foundDataSource as DataSourceType) : "";
  const deviceDropdownDisabled = !hasMultipleDevices;

  // Charts: one per property (meter tariffs together), all over the same period, as in Home Assistant's history.
  const zone = getTimeZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "Europe/Amsterdam";
  // Compare: all devices together (one series per device for a property they share), as HA's history graph;
  // and the previous period, faded, as HA's energy dashboard.
  const [compareDevices, setCompareDevices] = useState(false);
  const [withPrevious, setWithPrevious] = useState(false);
  const comparing = compareDevices && hasMultipleDevices;
  const { groups, propertiesOf, nameOf, titleOf } = useChartSources(devices, deviceIdentifierName, comparing, resolvedLanguage ?? "nl-NL", name => deviceSuffix(name, devices, t));
  const [period, setPeriod] = useState<Period | undefined>();
  const [openLevels, setOpenLevels] = useState<Level[]>([]);
  const periodKey = comparing
    ? "chart_period__all"
    : deviceIdentifierName
      ? `chart_period_${deviceIdentifierName.replace(/[^\w.-]/g, "_")}`
      : undefined;

  // The period of a source: the one chosen last for it, else the default for its first chart.
  useEffect(() => {
    if (!periodKey || !groups.length) return;
    let cancelled = false;
    SecureStore.getItemAsync(periodKey)
      .catch(() => null)
      .then(stored => {
        if (cancelled) return;
        const unit = (PERIOD_UNITS as string[]).includes(stored ?? "") ? (stored as PeriodUnit) : defaultPeriodUnit(groups[0].kind);
        setPeriod(periodAt(unit, Date.now(), zone));
      });
    return () => {
      cancelled = true;
    };
  }, [periodKey, groups.length > 0]);

  const changePeriod = (next: Period) => {
    if (periodKey && next.unit !== period?.unit) SecureStore.setItemAsync(periodKey, next.unit).catch(() => undefined);
    setPeriod(next);
  };

  // A period that holds the present moves on with the clock while the screen stays open: "last 24 hours" an hour
  // later, "today" after midnight. A period in the past stays where it was put.
  const now = useNow();
  const followsNow = useRef(false);
  useEffect(() => {
    // Whether the period held the present when it was chosen (or last moved on).
    followsNow.current = !!period && isCurrent(period, Date.now());
  }, [period?.start, period?.end]);
  useEffect(() => {
    if (period && followsNow.current && now >= period.end) setPeriod(periodAt(period.unit, now, zone));
  }, [now]);

  useEffect(() => {
    // The first device once the devices are known (also when they arrive after the screen opened), and again when the
    // chosen one is no longer in the account.
    const next = selectDevice(devices, deviceIdentifierName);
    if (next !== deviceIdentifierName) {
      setDeviceIdentifierName(next);
      setDisplayName(null);
    }
  }, [devices]);

  // The device's name from the manual server: the same query (and saved cache) as the data sources list, so the name
  // is there after a start while the server is down (it was fetched here each time, and showed "no devices linked").
  const { data: fetchedData } = useQuery({
    queryKey: ["manual-names", CompleteURL],
    queryFn: async () => {
      const response = await fetch(`${CompleteURL}`);
      if (!response.ok) throw new Error(`manual names: HTTP ${response.status}`);
      return (await response.json()) as Record<string, string>;
    },
    enabled: !!CompleteURL,
    staleTime: MANUAL_NAMES_STALE_TIME_MS,
    retry: 1,
  });

  const typeName = capitalizeFirstLetter(displayName ?? fetchedData?.[resolvedLanguage]);
  const suffix = deviceSuffix(deviceIdentifierName, devices, t);

  if (isLoading) {
    return (
      <Screen>
        <Box style={{ flex: 1 }} padded center>
          <StatusIndicator isLoading />
        </Box>
      </Screen>
    );
  }

  return (
    <Screen>
      <RefreshStatus fetching={isFetchingAny} updatedAt={devicesQuery.dataUpdatedAt} failed={devicesQuery.isError} />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={isFetchingAny}
            onRefresh={onRefresh}
            tintColor={theme.colors.tint}
            colors={[theme.colors.primary]}
          />
        }
      >
        <Box style={{ flex: 1 }} padded>
          <TouchableOpacity
            disabled={deviceDropdownDisabled || comparing}
            style={{
              ...styles.dropdown,
              ...(deviceDropdownDisabled || comparing ? { opacity: 0.5 } : null),
              marginBottom: 2,
            }}
            onPress={() => deviceBottomSheetRef.current?.present()}
          >
            <Text>
              {comparing
                ? t("screens.measurements.compare.all_devices")
                : typeName
                  ? withSuffix(typeName, suffix)
                  : t("screens.measurements.graph.no_devices")}
            </Text>
            <Icon name="chevron-down" size={16} color={theme.colors.grey2} />
          </TouchableOpacity>
          {deviceIdentifierName && period ? (
            <View style={{ width: "100%", marginTop: 12 }}>
              <PeriodBar period={period} zone={zone} onChange={changePeriod} />
              <View style={styles.compare}>
                <Chip
                  label={String(t("screens.measurements.compare.previous"))}
                  on={withPrevious}
                  onPress={() => setWithPrevious(v => !v)}
                />
                {hasMultipleDevices ? (
                  <Chip
                    label={String(t("screens.measurements.compare.devices"))}
                    on={compareDevices}
                    onPress={() => setCompareDevices(v => !v)}
                  />
                ) : null}
              </View>
              {LEVELS.map(level => {
                const inLevel = groups.filter(g => g.level === level);
                if (!inLevel.length) return null;
                // Main charts always; the others under a fold, fetched only when opened (see lib/charts/catalog.ts).
                const open = level === "main" || openLevels.includes(level);
                return (
                  <View key={level}>
                    {level !== "main" ? (
                      <TouchableOpacity
                        style={styles.fold}
                        onPress={() => setOpenLevels(o => (o.includes(level) ? o.filter(l => l !== level) : [...o, level]))}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: open }}
                      >
                        <Text bold style={{ fontSize: 15 }}>
                          {t(`screens.measurements.levels.${level}`)} ({inLevel.length})
                        </Text>
                        <Icon name={open ? "chevron-up" : "chevron-down"} size={18} color={theme.colors.tint} />
                      </TouchableOpacity>
                    ) : null}
                    {open
                      ? inLevel.map(group => (
                          <ChartCard
                            key={`${comparing ? "all" : deviceIdentifierName}-${group.key}`}
                            source={{ name: deviceIdentifierName, type: "device" }}
                            group={group}
                            propertiesOf={propertiesOf}
                            period={period}
                            zone={zone}
                            nameOf={nameOf}
                            titleOf={titleOf}
                            withPrevious={withPrevious}
                          />
                        ))
                      : null}
                  </View>
                );
              })}
            </View>
          ) : null}
          <DeviceBottomSheet
            bottomSheetRef={deviceBottomSheetRef}
            deviceName={deviceIdentifierName}
            onDeviceIdentifier={setDisplayName}
            onDisplayName={setDeviceIdentifierName}
          />
        </Box>
      </ScrollView>
    </Screen>
  );
}

/** A small on/off button for a way to compare. */
function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <TouchableOpacity
      style={[styles.chip, on && styles.chipOn]}
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
    >
      <Icon name={on ? "checkmark" : "add"} size={14} style={on ? styles.chipTextOn : styles.chipText} />
      <Text style={on ? styles.chipTextOn : styles.chipText}>{label}</Text>
    </TouchableOpacity>
  );
}

const useStyles = makeStyles(theme => ({
  compare: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: theme.spacing.md },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipOn: { borderColor: theme.colors.tint, backgroundColor: theme.colors.surfaceAlt },
  chipText: { fontSize: 13, color: theme.colors.textMuted },
  chipTextOn: { fontSize: 13, color: theme.colors.tint, fontFamily: "RobotoBold" },
  fold: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: theme.spacing.md,
    paddingHorizontal: 4,
    marginBottom: theme.spacing.sm,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  dropdown: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
  },
}));
