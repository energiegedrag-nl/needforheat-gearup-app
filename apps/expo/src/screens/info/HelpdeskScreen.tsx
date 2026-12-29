import { API_URL, BUILD_COMMIT } from "@env";
import { Button, makeStyles, Text } from "@rneui/themed";
import { format } from "date-fns";
import { enUS, nl } from "date-fns/locale";
import { nativeBuildVersion } from "expo-application";
import Constants from "expo-constants";
import { Platform, ScrollView, Share, View } from "react-native";

import useDevices from "@/hooks/device/useDevices";
import useTranslation from "@/hooks/translation/useTranslation";
import useUser from "@/hooks/user/useUser";
import { helpdeskText, HelpdeskSection } from "@/lib/helpdesk/helpdeskText";
import { roomName, withSuffix } from "@/lib/rooms";
import { toLocalDateTime } from "@/utils/tools";

/** "Samsung SM-S921B, Android 16"; iOS does not give the model without another library. */
function phoneDescription() {
  if (Platform.OS !== "android") return `${Platform.OS === "ios" ? "iOS" : Platform.OS} ${Platform.Version}`;
  const { Manufacturer, Model, Release } = Platform.constants;
  return `${Manufacturer} ${Model}, Android ${Release}`;
}

/**
 * Who you are in the study and what you use, to read out or send to the help desk: the participant number is how the
 * help desk finds your measurements in the Cockpit. Works without internet, with what the phone already knows.
 */
export default function HelpdeskScreen() {
  const styles = useStyles();
  const { t, resolvedLanguage } = useTranslation();
  const { user } = useUser();
  const { data: devices } = useDevices();
  const text = (key: string) => t(`screens.info_stack.helpdesk.${key}`) as string;

  function when(unixTime?: number | null) {
    const date = toLocalDateTime(unixTime);
    if (!date) return text("never");
    return resolvedLanguage === "nl-NL"
      ? format(date, "d MMM yyyy HH:mm", { locale: nl })
      : format(date, "MMM d, yyyy HH:mm", { locale: enUS });
  }

  const sections: HelpdeskSection[] = [
    {
      title: text("participation"),
      details: user
        ? [
            { label: text("participant"), value: String(user.id) },
            { label: text("campaign"), value: user.campaign.name },
            { label: text("active_since"), value: when(user.activated_at) },
          ]
        : [{ label: text("participant"), value: text("no_account") }],
    },
    {
      title: text("devices"),
      details: (user && devices ? devices : []).map(device => ({
        label: withSuffix(withSuffix(device.name, roomName(device.room, t)), device.own_name ?? undefined),
        value: t("screens.info_stack.helpdesk.latest_upload", { when: when(device.latest_upload) }) as string,
      })),
    },
    {
      title: text("app_and_phone"),
      details: [
        {
          label: text("app_version"),
          value: [Constants.expoConfig?.version ?? "N/A", `(${[nativeBuildVersion, BUILD_COMMIT].filter(Boolean).join(", ")})`].join(" "),
        },
        { label: text("phone"), value: phoneDescription() },
        { label: text("language"), value: resolvedLanguage },
        { label: text("server"), value: API_URL },
      ],
    },
  ];

  const onShare = () => {
    // Closing the share sheet without choosing an app is not an error.
    Share.share({ message: helpdeskText(text("title"), sections) }).catch(() => undefined);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.intro}>{text("intro")}</Text>
      {sections
        .filter(({ details }) => details.length > 0)
        .map(section => (
          <View key={section.title} style={styles.card}>
            <Text style={styles.heading}>{section.title}</Text>
            {section.details.map(({ label, value }) => (
              <View key={label} style={styles.row}>
                <Text style={styles.label}>{label}</Text>
                <Text selectable style={styles.value}>
                  {value}
                </Text>
              </View>
            ))}
          </View>
        ))}
      <Button title={text("share")} onPress={onShare} />
      <Text style={styles.note}>{text("note")}</Text>
    </ScrollView>
  );
}

const useStyles = makeStyles(theme => ({
  container: {
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  intro: {
    fontSize: 16,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
  },
  heading: {
    fontFamily: "RobotoMedium",
    fontSize: 17,
    marginBottom: theme.spacing.xs,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: theme.spacing.md,
    paddingVertical: 4,
  },
  label: {
    color: theme.colors.grey2,
  },
  value: {
    flexShrink: 1,
  },
  note: {
    fontSize: 13,
    color: theme.colors.grey2,
  },
}));
