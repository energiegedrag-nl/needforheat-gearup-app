import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import useTranslation from "../translation/useTranslation";

import { fetchCloudFeeds } from "@/api/account";
import { fetchDevices } from "@/api/device";
import { fetchEnergyQueries } from "@/api/energyquery";
import { fetchUser } from "@/api/user";
import { fetchDeviceBattery } from "@/hooks/device/useDeviceBattery";
import { BatteryStatus, batteryAmount, batteryNeedsAttention } from "@/lib/battery";
import { BRAND } from "@/lib/theme";
import { checkMissedUpload, processDataSources } from "@/utils/tools";

export default function useSuperLateDataSourceNotifier() {
  const { t } = useTranslation();

  const NOTIFICATION_HOUR_START = 22; // Start of silent hours (10 PM)
  const NOTIFICATION_HOUR_END = 7; // End of silent hours (7 AM)

  const notificationSentTodayKey = "notificationSentToday";
  const batteryNotificationSentTodayKey = "batteryNotificationSentToday";

  const shouldSendNotification = async () => {
    const lastNotificationSent = await SecureStore.getItemAsync(notificationSentTodayKey);
    const notificationSentToday =
      lastNotificationSent && new Date(lastNotificationSent).getDate() === new Date().getDate();
    return !notificationSentToday;
  };

  const saveNotificationSentToday = async () => {
    await SecureStore.setItemAsync(notificationSentTodayKey, new Date().toString());
  };

  const checkDataSources = async () => {
    console.log("Running background task to fetch devices, check status, and send notification...");
    let sendNotification = false;
    let badgeCounter = 0;

    const user = await fetchUser();
    const data = await fetchDevices();
    const cloudFeedData = await fetchCloudFeeds();
    const energyQueryData = await fetchEnergyQueries();
    const dataSourceList = user?.campaign.data_source_list;

    const connectedDevices: string[] = [];
    const entries = (dataSourceList?.items ?? []).flatMap(dataSource =>
      dataSourceList ? processDataSources(dataSource, data, cloudFeedData, energyQueryData, dataSourceList) : []
    );
    entries.forEach(processedDataSource => {
      if (checkMissedUpload(processedDataSource) === -2) {
        sendNotification = true;
        badgeCounter += 1;
      }
      if (processedDataSource.data_source?.category === "device_type" && processedDataSource.connected === 2 && processedDataSource.name) {
        connectedDevices.push(processedDataSource.name);
      }
    });

    await checkBatteries(connectedDevices);

    if (sendNotification) {
      const currentHour = new Date().getHours();
      let silentNotification = false;

      // Check if current hour is within silent hours (from 10 PM to 7 AM)
      if (currentHour >= NOTIFICATION_HOUR_START || currentHour < NOTIFICATION_HOUR_END) {
        console.log("Silent hours, turning off sound...");
        silentNotification = true;
      }

      const shouldSend = await shouldSendNotification();
      if (!shouldSend) {
        console.log("Notification already sent today.");
        await Notifications.setBadgeCountAsync(badgeCounter);
        return;
      }

      // Note: the previous implementation enabled sound/vibration *during* silent hours (inverted flag).
      await Notifications.scheduleNotificationAsync({
        content: {
          title: t("notifications.title") as string,
          body: t("notifications.message") as string,
          subtitle: Platform.OS === "ios" ? undefined : (t("notifications.subText") as string),
          badge: badgeCounter,
          sound: !silentNotification,
          color: BRAND.volt,
        },
        // Show immediately; on Android in channel "777" (created in index.js).
        trigger: Platform.OS === "android" ? { channelId: "777" } : null,
      });

      await saveNotificationSentToday();
    }
  };

  /**
   * A day or less of battery left on a device (generic firmware #battery, #batterybase): one notification a day, for
   * the device with the least left, quiet at night like the other notification.
   */
  const checkBatteries = async (deviceNames: string[]) => {
    let worst: BatteryStatus | undefined;
    for (const name of deviceNames) {
      try {
        const status = await fetchDeviceBattery(name);
        if (batteryNeedsAttention(status) && (!worst || (status?.hours ?? 0) < (worst.hours ?? 0))) worst = status;
      } catch (error) {
        console.warn(`Battery check of ${name} failed:`, error);
      }
    }
    if (!worst || worst.hours === undefined) return;

    const last = await SecureStore.getItemAsync(batteryNotificationSentTodayKey);
    if (last && new Date(last).toDateString() === new Date().toDateString()) return;

    const { unit, count } = batteryAmount(worst.hours);
    const amount = t(`screens.device_overview.device_list.device_info.battery_${unit}`, { count }) as string;
    const hour = new Date().getHours();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t("notifications.battery.title") as string,
        body: t(worst.batteryBase ? "notifications.battery.message_bbase" : "notifications.battery.message", {
          amount,
        }) as string,
        sound: !(hour >= NOTIFICATION_HOUR_START || hour < NOTIFICATION_HOUR_END),
        color: BRAND.volt,
      },
      trigger: Platform.OS === "android" ? { channelId: "777" } : null,
    });
    await SecureStore.setItemAsync(batteryNotificationSentTodayKey, new Date().toString());
  };

  return { checkDataSources };
}
