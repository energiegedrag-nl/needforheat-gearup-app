import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { BottomSheetModalMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import { ListItem, Text, makeStyles, useTheme } from "@rneui/themed";
import { useRef } from "react";
import { Alert, TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

import useDevices from "@/hooks/device/useDevices";
import useSetDeviceRoom from "@/hooks/device/useSetDeviceRoom";
import useSheetStyle from "@/hooks/theme/useSheetStyle";
import useTranslation from "@/hooks/translation/useTranslation";
import { ListItemTouchableOpacity } from "@/lib/listItemTouchables";
import { ROOMS, hasRoom, roomFor, roomName } from "@/lib/rooms";

/** The room a device is in, to choose or change; nothing for a device that has no room (a smart meter). */
export default function RoomPicker({ deviceName }: { deviceName: string }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const sheetStyle = useSheetStyle();
  const sheetRef = useRef<BottomSheetModalMethods>(null);
  const { data: devices } = useDevices();
  const { mutate: setRoom, isLoading } = useSetDeviceRoom();

  const device = devices?.find(d => d.name === deviceName);
  if (!device || !hasRoom(device.type)) return null;
  const room = roomName(device.room, t);

  const onChoose = (kind: string) => {
    sheetRef.current?.dismiss();
    setRoom(
      { name: device.name, room: roomFor(kind, device, devices) },
      { onError: () => Alert.alert(t("rooms.error_title") as string, t("rooms.error") as string) }
    );
  };

  return (
    <>
      <TouchableOpacity
        testID="room-picker"
        style={styles.button}
        disabled={isLoading}
        onPress={() => sheetRef.current?.present()}
        accessibilityRole="button"
      >
        <Icon name="home-outline" size={18} color={theme.colors.tint} />
        <Text style={styles.label}>{room ? t("rooms.current", { room }) : t("rooms.choose")}</Text>
        <Icon name="chevron-down" size={16} color={theme.colors.grey2} />
      </TouchableOpacity>
      <BottomSheetModal
        {...sheetStyle}
        ref={sheetRef}
        snapPoints={["60%", "90%"]}
        enablePanDownToClose
        backdropComponent={props => <BottomSheetBackdrop {...props} pressBehavior="close" disappearsOnIndex={-1} />}
      >
        <BottomSheetScrollView>
          <Text style={styles.title}>{t("rooms.title")}</Text>
          {ROOMS.map(kind => (
            <ListItem key={kind} onPress={() => onChoose(kind)} Component={ListItemTouchableOpacity}>
              <Text bold={roomFor(kind, device, devices) === device.room}>
                {roomName(roomFor(kind, device, devices), t)}
              </Text>
            </ListItem>
          ))}
        </BottomSheetScrollView>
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
  title: { fontFamily: "RobotoBold", fontSize: 16, paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md },
}));
