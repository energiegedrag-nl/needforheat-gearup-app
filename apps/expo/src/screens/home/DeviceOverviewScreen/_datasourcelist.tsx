import { useTheme } from "@rneui/themed";
import { useQueryClient } from "@tanstack/react-query";
import { t } from "i18next";
import { useCallback, useContext, useEffect, useState } from "react";
import { FlatList, View } from "react-native";
import { RefreshControl } from "react-native-gesture-handler";

import DeviceListItem from "./_listItem";
import ProgressBar from "./progressBar";

import RefreshStatus from "@/components/common/RefreshStatus";
import StatusIndicator from "@/components/common/StatusIndicator";
import useCloudFeeds from "@/hooks/cloud-feed/useCloudFeeds";
import useDevices from "@/hooks/device/useDevices";
import useEnergyQueries from "@/hooks/energyquery/useEnergyQueries";
import usePullToRefresh, { showsFetching } from "@/hooks/usePullToRefresh";
import { UserContext } from "@/providers/UserProvider";
import { deviceSuffix, timesInList } from "@/lib/rooms";
import { AllDataSourcesResponse, DataSourceListType } from "@/types/api";
import { processDataSources } from "@/utils/tools";

export default function DataSourceList({
  refresh,
  onRefresh,
  dataSourceList,
}: {
  refresh: boolean;
  dataSourceList: DataSourceListType;
  onRefresh: () => void;
}) {
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  const { isRefreshing: isRefreshingUser, refetch: refetchUser } = useContext(UserContext);
  // Asked for again every minute while in view, so a new upload shows without leaving the screen.
  const devices = useDevices({ live: true });
  const { data, isLoading, refetch } = devices;
  const cloudFeeds = useCloudFeeds();
  const { data: cloudFeedData, isLoading: isLoadingCloudFeeds } = cloudFeeds;
  const energyQueries = useEnergyQueries();
  const { data: energyQueryData, isLoading: isLoadingEnergyQueries } = energyQueries;
  // Fetching new data while the old is on screen: shown by the pull-down indicator and the status line, also when
  // the app starts the refresh itself (on start, on return to the app, on returning to this screen).
  const { refreshing, onRefresh: onPull } = usePullToRefresh(refreshData);
  const isFetchingAny =
    refreshing ||
    showsFetching(devices.isFetching, devices.dataUpdatedAt) ||
    cloudFeeds.isFetching ||
    energyQueries.isFetching ||
    isRefreshingUser;
  // The time of the devices only: they are what ages here. The energy queries are not fetched again by time
  // (useEnergyQueries), so counting them in would leave the line at an old time after every refresh.
  const updatedAt = devices.dataUpdatedAt;
  // "Could not update" only when the last attempt failed after the last success (not for an old error).
  const refreshFailed = [devices, energyQueries, cloudFeeds].some(
    query => query.isError && query.errorUpdatedAt > query.dataUpdatedAt
  );

  const [itemData, setItemData] = useState<AllDataSourcesResponse[]>([]);
  const [allItemsDone, setAllItemsDone] = useState(true);
  const [progress, setProgress] = useState("0/0");

  const [scrollEnabled, setScrollEnabled] = useState(true);
  const onSwipeBegin = useCallback(() => setScrollEnabled(false), []);
  const onSwipeEnd = useCallback(() => setScrollEnabled(true), []);

  useEffect(() => {
    if (dataSourceList) {
      let connectedCount = 0;
      const newData: AllDataSourcesResponse[] = [];

      dataSourceList.items.forEach(dataSource => {
        const entries = processDataSources(dataSource, data, cloudFeedData, energyQueryData, dataSourceList);

        // Progress counts what the campaign asks for, not the devices added on top of that.
        const paired = entries.filter(entry => entry.connected === 2).length;
        connectedCount += Math.min(paired, timesInList(dataSource, dataSourceList.items));
        newData.push(...entries);
      });

      newData.sort((a, b) => {
        const orderA = a.data_source?.order;
        const orderB = b.data_source?.order;

        // If either order is null, retain the original order
        if (!orderA || !orderB) {
          return 0;
        } else {
          return orderA - orderB;
        }
      });
      setItemData(newData);

      const progressString = `${connectedCount}/${dataSourceList.items.length}`;
      setProgress(progressString);
    } else {
      setProgress("0/0");
      setItemData(data ?? []);
    }
  }, [dataSourceList, data, cloudFeedData, energyQueryData]);

  useEffect(() => {
    if (refresh) {
      // Returning to this screen: refresh only what is stale (older than a minute).
      queryClient.refetchQueries({ stale: true, type: "active" });
      onRefresh();
    }
  }, [refresh, onRefresh, queryClient]);

  useEffect(() => {
    let itemDone = true;
    itemData.forEach(source => {
      if (source.connected !== 2) {
        itemDone = false;
      }
    });

    if (itemDone) {
      setAllItemsDone(true);
    } else {
      setAllItemsDone(false);
    }
  }, [itemData]);

  // "Add another" goes below the last module of a type, once all of that type are paired.
  const lastModule = (dataSourceId?: number) => {
    const entries = itemData.filter(entry => entry.data_source?.id === dataSourceId);
    const last = entries[entries.length - 1];
    if (last?.data_source?.category !== "device_type") return undefined;
    return entries.every(entry => entry.connected === 2) ? last : undefined;
  };

  const refreshAfter20Seconds = () => {
    setTimeout(() => {
      refetch();
    }, 20000); // 10000 milliseconds = 10 seconds
  };

  // Only a full-screen spinner when there is nothing to show yet (first start without saved data).
  if (isLoading || isLoadingCloudFeeds || isLoadingEnergyQueries) {
    return <StatusIndicator isLoading />;
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Progress right under the title, then when the list was brought up to date. */}
      <ProgressBar progress={progress} />
      <RefreshStatus fetching={isFetchingAny} updatedAt={updatedAt} failed={refreshFailed} />
      <FlatList<AllDataSourcesResponse>
        data={itemData || data}
        contentContainerStyle={{ flexGrow: 1 }}
        style={{ width: "100%" }}
        keyExtractor={(item, index) => (item.connected === 2 ? item.name : `${item.name}-${index}`)}
        renderItem={({ item }) => (
          <DeviceListItem
            {...{
              item,
              onSwipeBegin,
              onSwipeEnd,
              allItemsDone,
              refreshAfter20Seconds,
              suffix: item.data_source?.category === "device_type" ? deviceSuffix(item.name, data, t) : undefined,
              canAddAnother: item === lastModule(item.data_source?.id),
            }}
          />
        )}
        ListEmptyComponent={
          <StatusIndicator isError errorText={t("screens.device_overview.device_list.empty_collection")} />
        }
        refreshControl={
          <RefreshControl
            enabled
            onRefresh={onPull}
            refreshing={isFetchingAny}
            tintColor={theme.colors.tint}
            colors={[theme.colors.primary]}
          />
        }
        scrollEnabled={scrollEnabled}
      />
    </View>
  );

  function refreshData() {
    // Pulled down: everything on this screen, stale or not.
    return Promise.all([
      refetchUser(),
      refetch(),
      energyQueries.refetch(),
      cloudFeeds.refetch(),
      // Also what each item fetches for itself: names from the manual server (otherwise kept a day), battery, intervals.
      queryClient.invalidateQueries({ queryKey: ["manual-names"] }),
      queryClient.invalidateQueries({ queryKey: ["device-battery"] }),
      queryClient.invalidateQueries({ queryKey: ["device-intervals"] }),
    ]);
  }
}
