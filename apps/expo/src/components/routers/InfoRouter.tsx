import { createNativeStackNavigator } from "@react-navigation/native-stack";

import useStackScreenOptions from "./useStackScreenOptions";

import useTranslation from "@/hooks/translation/useTranslation";
import FAQScreen from "@/screens/info/FAQScreen";
import HelpdeskScreen from "@/screens/info/HelpdeskScreen";
import InfoScreen from "@/screens/info/InfoScreen";
import PrivacyScreen from "@/screens/info/PrivacyScreen";
import { InfoStackParamList } from "@/types/navigation";

const InfoStack = createNativeStackNavigator<InfoStackParamList>();

export default function InfoStackScreen() {
  const { t } = useTranslation();
  const screenOptions = useStackScreenOptions();

  return (
    <InfoStack.Navigator initialRouteName="InfoScreen" screenOptions={screenOptions}>
      <InfoStack.Screen
        name="InfoScreen"
        options={{ title: t("screens.info_stack.info.title") as string }}
        component={InfoScreen}
      />
      <InfoStack.Screen
        name="HelpdeskScreen"
        options={{ title: t("screens.info_stack.helpdesk.title") as string }}
        component={HelpdeskScreen}
      />
      <InfoStack.Screen name="FAQScreen" options={{ title: t("screens.info_stack.faq.title") as string }} component={FAQScreen} />
      <InfoStack.Screen
        name="PrivacyScreen"
        options={{ title: t("screens.info_stack.privacy.title") as string }}
        component={PrivacyScreen}
      />
    </InfoStack.Navigator>
  );
}
