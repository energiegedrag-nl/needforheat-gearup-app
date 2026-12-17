import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Button, useTheme } from "@rneui/themed";
import { useEffect, useRef, useState } from "react";

import { StatusMessage } from "@/components/common/StatusMessage";
import Timeline from "@/components/common/Timeline";
import Box from "@/components/elements/Box";
import usePostEnergyQuery from "@/hooks/energyquery/usePostEnergyQuery";
import useTranslation from "@/hooks/translation/useTranslation";
import { useDisableBackButton } from "@/hooks/useDisableBackButton";
import {
  bucketForPostcode,
  chooseHome,
  Dwelling,
  dwellingsOfPostcode,
  isSingleFamily,
  parseAddressText,
  uploadValues,
} from "@/lib/databuckets/bucket";
import { deleteBuckets, fetchIndex, fetchManifest, getBucket } from "@/lib/databuckets/download";
import { applyUhiToH, uhiForPostcode } from "@/lib/heatSignature/uhi";
import { parseRoundingRules, roundForUpload, thermalInertiaFromRounded } from "@/lib/privacy/rounding";
import { EnergyQuery } from "@/types/api";
import { HomeStackParamList } from "@/types/navigation";

type BuildingProfileProgressScreenProps = NativeStackScreenProps<HomeStackParamList, "BuildingProfileProgressScreen">;

export default function BuildingProfileProgressScreen({ navigation, route }: BuildingProfileProgressScreenProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { location, dataSource } = route.params;
  const postEnergyQuery = usePostEnergyQuery();
  const [showButton, setShowButton] = useState<boolean>(false);
  //Timeline items
  // 1. the address list (manifest and postcode index), 2. the bucket of the region and the home in it
  const [isIndexReceived, setIsIndexReceived] = useState<boolean>(false);
  const [isIndexError, setIsIndexError] = useState<boolean>(false);

  const [isBucketReceived, setIsBucketReceived] = useState<boolean>(false);
  const [isBucketError, setIsBucketError] = useState<boolean>(false);
  // The address is not in the bucket (or not in the index): a typing error, or a home too new.
  const [isNotFound, setIsNotFound] = useState<boolean>(false);

  const [isCalculating, setisCalculating] = useState<boolean>(false);
  const [isCalculatingError, setisCalculatingError] = useState<boolean>(false);
  // The home is not one the app can calculate yet (not single-family, e.g. an apartment).
  const [isUnsuitable, setIsUnsuitable] = useState<boolean>(false);

  const [isSucces, setisSucces] = useState<boolean>(false);
  const [isSuccesError, setisSuccesError] = useState<boolean>(false);
  //End timeline items

  // Expected durations (s) until the phone has timed the steps itself; step 2 downloads about 10 MB.
  const timelineData = [
    {
      title: t("screens.home_stack.energy_query.building_profile_progress.alert.initial_data.title"),
      description: t("screens.home_stack.energy_query.building_profile_progress.alert.initial_data.message"),
      finished: isIndexReceived,
      loading: !isIndexReceived && !isIndexError && !isNotFound,
      error: isIndexError || (isNotFound && !isIndexReceived),
      timingKey: "building_profile.index",
      expected__s: 2,
    },
    {
      title: t("screens.home_stack.energy_query.building_profile_progress.alert.data.title"),
      description: t("screens.home_stack.energy_query.building_profile_progress.alert.data.message"),
      finished: isBucketReceived,
      loading: isIndexReceived && !isBucketReceived && !isBucketError && !isNotFound,
      error: isBucketError || (isNotFound && isIndexReceived),
      timingKey: "building_profile.bucket",
      expected__s: 20,
    },
    {
      title: t("screens.home_stack.energy_query.building_profile_progress.alert.calculating.title"),
      description: t("screens.home_stack.energy_query.building_profile_progress.alert.calculating.message"),
      finished: isCalculating,
      loading: isBucketReceived && !isCalculating && !isCalculatingError && !isUnsuitable,
      error: isCalculatingError || isUnsuitable,
      timingKey: "building_profile.calculating",
      expected__s: 1,
    },
    {
      title: t("screens.home_stack.energy_query.building_profile_progress.alert.sending.title"),
      description: t("screens.home_stack.energy_query.building_profile_progress.alert.sending.message"),
      finished: isSucces,
      loading: isCalculating && !isSucces && !isSuccesError,
      error: isSuccesError,
      timingKey: "building_profile.sending",
      expected__s: 3,
    },
  ];
  const onLeave = () => navigation.navigate("HomeScreen");

  const MainFunction = async () => {
    // The home comes from one data bucket of the own NeedForHeat server (docs/databuckets.md): the
    // whole file of the region is fetched and the home is chosen on the phone. The address itself is
    // sent nowhere.
    const address = parseAddressText(location);
    if (!address) {
      setIsNotFound(true);
      setShowButton(true);
      return;
    }

    let manifest: Awaited<ReturnType<typeof fetchManifest>>;
    let bucket: number | null;
    try {
      manifest = await fetchManifest();
      bucket = bucketForPostcode(await fetchIndex(manifest), address.postcode);
    } catch {
      setIsIndexError(true);
      setShowButton(true);
      return;
    }
    if (bucket === null) {
      setIsNotFound(true);
      setShowButton(true);
      return;
    }
    setIsIndexReceived(true);

    let home: Dwelling | undefined;
    try {
      const file = await getBucket(manifest, bucket);
      home = chooseHome(await dwellingsOfPostcode(file, address.postcode), address)[0];
    } catch {
      setIsBucketError(true);
      setShowButton(true);
      return;
    }
    if (!home) {
      setIsNotFound(true);
      setShowButton(true);
      return;
    }
    setIsBucketReceived(true);

    // Only single-family homes for now: the method needs a single-family building (RVO reference dwellings).
    // Stop with a clear message and send nothing, instead of reporting a calculation error.
    if (!isSingleFamily(home)) {
      setIsUnsuitable(true);
      setShowButton(true);
      deleteBuckets();
      return;
    }

    // 3. The heat signature from the bucket (computed with AnonyMate for every Dutch dwelling).
    const currentLocaleTimeInUnix = Math.floor(Date.now() / 1000);
    const measurements: { value: string; property: { name: string }; time: number }[] = [];
    const add = (name: string, value: string | number) =>
      measurements.push({ value: String(value), property: { name }, time: currentLocaleTimeInUnix });
    try {
      // Everything is rounded with the campaign's rules (or the defaults) before upload; values without a
      // rule are not uploaded.
      const rules = parseRoundingRules(dataSource.item.Rounding);
      const values = uploadValues(home);
      // H with the urban heat island folded in (RIVM per PC4, bundled), as a learning model with KNMI
      // weather would see it; the heat island itself is not uploaded (modelbijsluiter §C6). The bucket's H
      // is without it.
      if (values.heat_tr_building_cond__W_K_1 !== undefined) {
        values.heat_tr_building_cond__W_K_1 = applyUhiToH(
          values.heat_tr_building_cond__W_K_1,
          uhiForPostcode(home.postcode),
        );
      }
      const rounded = roundForUpload(values, rules);
      for (const [name, value] of Object.entries(rounded)) add(name, value);
      // Thermal inertia τ = C / H in whole hours, from the *rounded* C and H: so it tells no more than
      // they do (from the exact values it would narrow them down).
      const tau = thermalInertiaFromRounded(rounded);
      if (tau !== null) add("thermal_inertia__h", tau);
      if (!measurements.length) throw new Error("nothing calculated");
      setisCalculating(true);
    } catch {
      setShowButton(true);
      setisCalculatingError(true);
      return;
    }

    // The time zone goes with the weather zone (WeatherLocationResultScreen), not here.

    // Creating energy query
    const energyQuery: EnergyQuery = {
      energy_query_type: {
        id: dataSource.item.ID,
      },
      uploads: [
        {
          measurements,
          instance_id: dataSource.item.ID,
          instance_type: "energy_query_type",
          device_time: currentLocaleTimeInUnix,
          size: measurements.length,
        },
      ],
    };

    try {
      await postEnergyQuery(energyQuery);
      // Needed once: the downloaded bucket goes now (on a failed upload it stays, for a retry).
      deleteBuckets();
      setisSucces(true);
      setShowButton(true);
    } catch (error) {
      console.error("An error occurred posting Building profile query:", error);
      setisSuccesError(true);
      setShowButton(true);
    }
  };

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    MainFunction();
  }, []);

  // Disable going back to force the user to use the buttons
  useDisableBackButton(true);

  return (
    <Box padded style={{ flex: 1, justifyContent: "space-between" }}>
      <Box fullWidth>
        <Timeline items={timelineData} />
      </Box>
      <Box padded>
        {isSucces ? (
          <StatusMessage
            label={t("screens.home_stack.energy_query.building_profile_progress.success.title")}
            message={t("screens.home_stack.energy_query.building_profile_progress.success.message")}
          />
        ) : null}

        {isNotFound ? (
          <StatusMessage
            label={t("screens.home_stack.energy_query.building_profile_progress.fail.title")}
            message={t("screens.home_stack.energy_query.building_profile_progress.fail.notfound.message")}
          />
        ) : isIndexError ? (
          <StatusMessage
            label={t("screens.home_stack.energy_query.building_profile_progress.fail.title")}
            message={t("screens.home_stack.energy_query.building_profile_progress.fail.bag.message")}
          />
        ) : isBucketError ? (
          <StatusMessage
            label={t("screens.home_stack.energy_query.building_profile_progress.fail.title")}
            message={t("screens.home_stack.energy_query.building_profile_progress.fail.3dbag.message")}
          />
        ) : isUnsuitable ? (
          <StatusMessage
            label={t("screens.home_stack.energy_query.building_profile_progress.fail.unsuitable.title")}
            message={t("screens.home_stack.energy_query.building_profile_progress.fail.unsuitable.message")}
          />
        ) : isCalculatingError ? (
          <StatusMessage
            label={t("screens.home_stack.energy_query.building_profile_progress.fail.title")}
            message={t("screens.home_stack.energy_query.building_profile_progress.fail.calculating.message")}
          />
        ) : isSuccesError ? (
          <StatusMessage
            label={t("screens.home_stack.energy_query.building_profile_progress.fail.title")}
            message={t("screens.home_stack.energy_query.building_profile_progress.fail.sending.message")}
          />
        ) : null}
      </Box>
      <Box style={{ flex: 1, width: "100%", alignItems: "center", justifyContent: "flex-end" }}>
        {showButton ? (
          <Button
            title={t("common.back_to_home") as string}
            containerStyle={{ width: "100%", marginTop: theme.spacing.md }}
            onPress={onLeave}
          />
        ) : null}
      </Box>
    </Box>
  );
}
