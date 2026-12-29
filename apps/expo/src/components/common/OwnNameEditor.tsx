import { BottomSheetBackdrop, BottomSheetModal, BottomSheetView } from "@gorhom/bottom-sheet";
import { BottomSheetModalMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import { Button, Text, makeStyles, useTheme } from "@rneui/themed";
import { RefObject, useRef, useState } from "react";
import { Alert, TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

import { BottomSheetTextInput } from "@/components/common/BottomSheetTextInput";
import Box from "@/components/elements/Box";
import useDevices from "@/hooks/device/useDevices";
import useSetDeviceOwnName from "@/hooks/device/useSetDeviceOwnName";
import useSheetStyle from "@/hooks/theme/useSheetStyle";
import useTranslation from "@/hooks/translation/useTranslation";
import useOpenManualPage from "@/hooks/useOpenManualPage";
import useCampaignPageUri from "@/hooks/user/useCampaignPageUri";
import { Device, MAX_OWN_NAME_LENGTH, cleanOwnName } from "@/lib/rooms";

type OwnNameSheetProps = {
  device: Device;
  sheetRef: RefObject<BottomSheetModalMethods | null>;
  /** After the name was stored on the server. */
  onSaved?: (ownName: string) => void;
};

/**
 * The sheet to type what the participant calls a device. The name goes to the server of the campaign, so that a
 * researcher can see where a device was; that is said here, where it is typed.
 */
export function OwnNameSheet({ device, sheetRef, onSaved }: OwnNameSheetProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const sheetStyle = useSheetStyle();
  const openManualPage = useOpenManualPage();
  const campaignPageUri = useCampaignPageUri();
  const { mutate: setOwnName, isLoading } = useSetDeviceOwnName();
  // Undefined: nothing typed since the sheet opened, so the name stays as it is.
  const [text, setText] = useState<string>();

  const onSave = () => {
    const ownName = cleanOwnName(text ?? device.own_name ?? "");
    setOwnName(
      { name: device.name, ownName },
      {
        onSuccess: () => {
          sheetRef.current?.dismiss();
          onSaved?.(ownName);
        },
        onError: () => Alert.alert(t("own_name.error_title") as string, t("rooms.error") as string),
      }
    );
  };

  return (
    <BottomSheetModal
      {...sheetStyle}
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      onDismiss={() => setText(undefined)}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
      backdropComponent={props => <BottomSheetBackdrop {...props} pressBehavior="close" disappearsOnIndex={-1} />}
    >
      <BottomSheetView>
        <Box padded>
          <Text style={styles.title}>{t("own_name.title")}</Text>
          <BottomSheetTextInput
            containerStyle={{ marginTop: theme.spacing.md }}
            defaultValue={device.own_name ?? ""}
            placeholder={t("own_name.placeholder") as string}
            onChangeText={(value: string) => setText(value)}
            maxLength={MAX_OWN_NAME_LENGTH}
            autoComplete="off"
            testID="own-name-input"
          />
          <Text style={styles.notice}>{t("own_name.notice")}</Text>
          <TouchableOpacity onPress={() => openManualPage(campaignPageUri("privacy"))} accessibilityRole="link">
            <Text style={styles.link}>{t("own_name.privacy")}</Text>
          </TouchableOpacity>
          <Button fullWidth title={t("own_name.save") as string} onPress={onSave} loading={isLoading} disabled={isLoading} />
        </Box>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

/** What the participant calls a device without a room (a smart meter module), to type or change. */
export default function OwnNameEditor({ deviceName }: { deviceName: string }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const sheetRef = useRef<BottomSheetModalMethods>(null);
  const { data: devices } = useDevices();

  const device = devices?.find(d => d.name === deviceName);
  if (!device) return null;

  return (
    <>
      <TouchableOpacity
        testID="own-name"
        style={styles.button}
        onPress={() => sheetRef.current?.present()}
        accessibilityRole="button"
      >
        <Icon name="pencil-outline" size={18} color={theme.colors.tint} />
        <Text style={styles.label}>
          {device.own_name ? t("own_name.current", { name: device.own_name }) : t("own_name.choose")}
        </Text>
      </TouchableOpacity>
      <OwnNameSheet device={device} sheetRef={sheetRef} />
    </>
  );
}

const useStyles = makeStyles(theme => ({
  button: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: 8,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  label: { color: theme.colors.tint },
  title: { fontFamily: "RobotoBold", fontSize: 16 },
  notice: { color: theme.colors.grey2, fontSize: 14 },
  link: { color: theme.colors.tint, fontSize: 14, marginTop: theme.spacing.sm, marginBottom: theme.spacing.lg },
}));
