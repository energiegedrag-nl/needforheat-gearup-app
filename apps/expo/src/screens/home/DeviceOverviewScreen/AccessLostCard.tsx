import { NavigationProp, useNavigation } from "@react-navigation/native";
import { Button, makeStyles, Text, useTheme } from "@rneui/themed";
import { View } from "react-native";

import useTranslation from "@/hooks/translation/useTranslation";
import { HomeStackParamList } from "@/types/navigation";

/** This phone has no access to the account any more: why that can be, and the way back in. */
export default function AccessLostCard() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = useStyles();
  const navigation = useNavigation<NavigationProp<HomeStackParamList>>();

  return (
    <View style={styles.card} accessibilityRole="alert">
      <Text style={styles.title}>{t("screens.home_stack.access_lost.title")}</Text>
      <Text style={styles.message}>{t("screens.home_stack.access_lost.message")}</Text>
      <Button
        title={t("screens.home_stack.already_invited.scan_button") as string}
        icon={{ name: "qr-code-outline", type: "ionicon", color: theme.colors.onPrimary }}
        onPress={() => navigation.navigate("ScanInvitationScreen")}
      />
    </View>
  );
}

const useStyles = makeStyles(theme => ({
  card: {
    alignSelf: "stretch",
    marginBottom: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  title: {
    fontFamily: "RobotoBold",
    fontSize: 18,
  },
  message: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    lineHeight: 22,
  },
}));
