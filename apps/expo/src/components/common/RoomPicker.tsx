import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { BottomSheetModalMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import { ListItem, Text, makeStyles, useTheme } from "@rneui/themed";
import { useRef } from "react";
import { Alert, TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

import OwnNameEditor, { OwnNameSheet } from "@/components/common/OwnNameEditor";
import useDevices from "@/hooks/device/useDevices";
import useSetDeviceOwnName from "@/hooks/device/useSetDeviceOwnName";
import useSetDeviceRoom from "@/hooks/device/useSetDeviceRoom";
import useSheetStyle from "@/hooks/theme/useSheetStyle";
import useTranslation from "@/hooks/translation/useTranslation";
import { ListItemTouchableOpacity } from "@/lib/listItemTouchables";
import { ROOMS, hasRoom, roomFor, roomName } from "@/lib/rooms";

/**
 * Where a device is, to choose or change: one of the rooms, or an own name instead (the last choice in the list). One of
 * the two: choosing a room clears the own name and the other way round; the server keeps what it was before.
 * A device that has no room (a smart meter module) gets only the own name.
 */
export default function RoomPicker({ deviceName }: { deviceName: string }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const sheetStyle = useSheetStyle();
  const sheetRef = useRef<BottomSheetModalMethods>(null);
  const { data: devices } = useDevices();
  const nameSheetRef = useRef<BottomSheetModalMethods>(null);
  const typeName = useRef(false);
  const { mutate: setRoom, isLoading } = useSetDeviceRoom();
  const { mutate: setOwnName } = useSetDeviceOwnName();

  const device = devices?.find(d => d.name === deviceName);
  if (!device) return null;
  if (!hasRoom(device.type)) return <OwnNameEditor deviceName={deviceName} />;
  const room = roomName(device.room, t);

  const onError = () => Alert.alert(t("rooms.error_title") as string, t("rooms.error") as string);

  const onChoose = (kind: string) => {
    sheetRef.current?.dismiss();
    setRoom(
      { name: device.name, room: roomFor(kind, device, devices) },
      {
        onSuccess: () => {
          if (device.own_name) setOwnName({ name: device.name, ownName: "" }, { onError });
        },
        onError,
      }
    );
  };

  // The sheet for the name opens when this one has closed.
  const onOwnName = () => {
    typeName.current = true;
    sheetRef.current?.dismiss();
  };

  const onDismiss = () => {
    if (typeName.current) nameSheetRef.current?.present();
    typeName.current = false;
  };

  const onNameSaved = (ownName: string) => {
    if (ownName && device.room) setRoom({ name: device.name, room: "" }, { onError });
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
        <Text style={styles.label}>
          {device.own_name
            ? t("own_name.current", { name: device.own_name })
            : room
            ? t("rooms.current", { room })
            : t("rooms.choose")}
        </Text>
        <Icon name="chevron-down" size={16} color={theme.colors.grey2} />
      </TouchableOpacity>
      <BottomSheetModal
        {...sheetStyle}
        ref={sheetRef}
        snapPoints={["60%", "90%"]}
        enablePanDownToClose
        onDismiss={onDismiss}
        backdropComponent={props => <BottomSheetBackdrop {...props} pressBehavior="close" disappearsOnIndex={-1} />}
      >
        <BottomSheetScrollView>
          <Text style={styles.title}>{t("rooms.title")}</Text>
          {ROOMS.map(kind => (
            <ListItem key={kind} onPress={() => onChoose(kind)} Component={ListItemTouchableOpacity}>
              <Text bold={!device.own_name && roomFor(kind, device, devices) === device.room}>
                {roomName(roomFor(kind, device, devices), t)}
              </Text>
            </ListItem>
          ))}
          <ListItem testID="room-own-name" onPress={onOwnName} Component={ListItemTouchableOpacity}>
            <Icon name="pencil-outline" size={18} color={theme.colors.tint} />
            <Text bold={!!device.own_name}>
              {device.own_name ? t("own_name.current", { name: device.own_name }) : t("own_name.option")}
            </Text>
          </ListItem>
        </BottomSheetScrollView>
      </BottomSheetModal>
      <OwnNameSheet device={device} sheetRef={nameSheetRef} onSaved={onNameSaved} />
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
