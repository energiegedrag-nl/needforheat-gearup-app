import { useIsFocused } from "@react-navigation/native";
import { makeStyles, Button, Text } from "@rneui/themed";
import { CameraView, BarcodeScanningResult } from "expo-camera";
import { useContext, useEffect, useRef, useState } from "react";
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
  const [failed, setFailed] = useState(false);
  // The camera can report the same code again before the next render.
  const busy = useRef(false);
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

  function scanAgain() {
    busy.current = false;
    setFailed(false);
    setScanned(false);
  }

  async function onBarcodeScanned({ data }: BarcodeScanningResult) {
    if (busy.current) return;
    busy.current = true;
    setScanned(true);
    const result = await activateInvitation(data);
    if (result === "none") {
      Alert.alert(
        t("screens.home_stack.scan_invitation.not_an_invitation.title") as string,
        t("screens.home_stack.scan_invitation.not_an_invitation.message") as string,
        [{ text: "OK", onPress: scanAgain }],
        { onDismiss: scanAgain }
      );
      return;
    }
    // The provider has shown the error, or the user kept the current account. Scan again only on request: the camera still sees the same QR code, so
    // scanning on by itself would repeat the error without end.
    if (result === "failed" || result === "declined") setFailed(true);
  }

  useEffect(() => {
    if (!focused) {
      scanAgain();
    } else if (!hasPermission) {
      askForCameraPermission();
    }
  }, [focused]);

  return (
    <Box center>
      <Text style={styles.title}>{t("screens.home_stack.scan_invitation.expanded_title")}</Text>
      <Text style={styles.description}>{t("screens.home_stack.scan_invitation.description")}</Text>
      {failed ? (
        <Button
          containerStyle={{ width: "100%" }}
          title={t("screens.home_stack.scan_invitation.scan_again") as string}
          onPress={scanAgain}
        />
      ) : hasPermission ? (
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
