import { BottomSheetBackdrop, BottomSheetModal, BottomSheetView } from "@gorhom/bottom-sheet";
import { BottomSheetModalMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import { Button, Text, makeStyles, useTheme } from "@rneui/themed";
import { useRef, useState } from "react";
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
import { MAX_OWN_NAME_LENGTH, cleanOwnName } from "@/lib/rooms";

/**
 * What the participant calls a device, to type or change. The name goes to the server of the campaign, so that a
 * researcher can see where a device was; that is said here, where it is typed.
 */
export default function OwnNameEditor({ deviceName }: { deviceName: string }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const sheetStyle = useSheetStyle();
  const sheetRef = useRef<BottomSheetModalMethods>(null);
  const openManualPage = useOpenManualPage();
  const campaignPageUri = useCampaignPageUri();
  const { data: devices } = useDevices();
  const { mutate: setOwnName, isLoading } = useSetDeviceOwnName();
  const [text, setText] = useState("");

  const device = devices?.find(d => d.name === deviceName);
  if (!device) return null;

  const onOpen = () => {
    setText(device.own_name ?? "");
    sheetRef.current?.present();
  };

  const onSave = () => {
    setOwnName(
      { name: device.name, ownName: cleanOwnName(text) },
      {
        onSuccess: () => sheetRef.current?.dismiss(),
        onError: () => Alert.alert(t("own_name.error_title") as string, t("rooms.error") as string),
      }
    );
  };

  return (
    <>
      <TouchableOpacity testID="own-name" style={styles.button} onPress={onOpen} accessibilityRole="button">
        <Icon name="pencil-outline" size={18} color={theme.colors.tint} />
        <Text style={styles.label}>
          {device.own_name ? t("own_name.current", { name: device.own_name }) : t("own_name.choose")}
        </Text>
      </TouchableOpacity>
      <BottomSheetModal
        {...sheetStyle}
        ref={sheetRef}
        enableDynamicSizing
        enablePanDownToClose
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
