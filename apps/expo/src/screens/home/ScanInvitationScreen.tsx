import { useIsFocused } from "@react-navigation/native";
import { makeStyles, Button, Text } from "@rneui/themed";
import { CameraView, BarcodeScanningResult } from "expo-camera";
import { useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import { openSettings } from "react-native-permissions";

import Box from "@/components/elements/Box";
import useTranslation from "@/hooks/translation/useTranslation";
import useCameraPermission from "@/hooks/useCameraPermission/useCameraPermission";
import { UserContext } from "@/providers/UserProvider";

/**
 * Scans the QR code on a (paper or on-screen) invitation and activates the account with its token.
 * Works however the app was installed (store, TestFlight, sideloaded APK) and without a verified app link.
 */
export default function ScanInvitationScreen() {
  const [scanned, setScanned] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const styles = useStyles();
  const focused = useIsFocused();
  const { requestCameraPermission, checkCameraPermission } = useCameraPermission();
  const { activateInvitation } = useContext(UserContext);
  const { t } = useTranslation();

  async function askForCameraPermission() {
    if (await checkCameraPermission()) {
      setHasPermission(true);
      return;
    }
    try {
      await requestCameraPermission();
      setHasPermission(await checkCameraPermission());
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("screens.home_stack.qr_scanner.errors.camera_request_failed");
      Alert.alert(t("screens.home_stack.qr_scanner.errors.no_permission") as string, message as string, [
        {
          text: t("screens.home_stack.search_device.open_settings") as string,
          onPress: () => {
            openSettings().catch(() => undefined);
          },
        },
        { text: "OK" },
      ]);
    }
  }

  async function onBarcodeScanned({ data }: BarcodeScanningResult) {
    setScanned(true);
    const isInvitation = await activateInvitation(data);
    if (!isInvitation) {
      Alert.alert(
        t("screens.home_stack.scan_invitation.not_an_invitation.title") as string,
        t("screens.home_stack.scan_invitation.not_an_invitation.message") as string,
        [{ text: "OK", onPress: () => setScanned(false) }]
      );
      return;
    }
    // After a failed activation (the error is shown by the provider) the user can scan again.
    setScanned(false);
  }

  useEffect(() => {
    if (!focused) {
      setScanned(false);
    } else if (!hasPermission) {
      askForCameraPermission();
    }
  }, [focused]);

  return (
    <Box center>
      <Text style={styles.title}>{t("screens.home_stack.scan_invitation.expanded_title")}</Text>
      <Text style={styles.description}>{t("screens.home_stack.scan_invitation.description")}</Text>
      {hasPermission ? (
        focused && (
          <CameraView
            onBarcodeScanned={scanned ? undefined : onBarcodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            style={{ flex: 1, width: "100%", height: "100%" }}
          />
        )
      ) : (
        <Button
          containerStyle={{ width: "100%" }}
          title={t("screens.home_stack.qr_scanner.camera.alert.enable_button") as string}
          onPress={() => askForCameraPermission()}
        />
      )}
    </Box>
  );
}

const useStyles = makeStyles(theme => ({
  title: {
    marginTop: theme.spacing.xl,
    fontFamily: "RobotoBold",
    fontSize: 24,
    paddingHorizontal: theme.spacing.lg,
  },
  description: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
  },
}));
