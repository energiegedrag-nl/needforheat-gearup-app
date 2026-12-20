import { NavigationProp, useNavigation } from "@react-navigation/native";
import { QueryObserverResult, RefetchOptions, RefetchQueryFilters, useQueryClient } from "@tanstack/react-query";
import * as Burnt from "burnt";
import * as Application from "expo-application";
import * as SecureStore from "expo-secure-store";
import { createContext, PropsWithChildren, useEffect, useRef } from "react";
import { Alert, Platform } from "react-native";

import { fetchInvitation } from "@/api/account";
import { getAuthToken, setAuthToken } from "@/constants";
import useActivateAccount from "@/hooks/account/useActivateAccount";
import useTranslation from "@/hooks/translation/useTranslation";
import useAppLinks from "@/hooks/useAppLinks";
import useUser from "@/hooks/user/useUser";
import { accountOf, accountSwitch, activationProblem } from "@/lib/invitation/activationProblem";
import { invitationTokenFrom } from "@/lib/invitation/invitationToken";
import { clearQueryCache } from "@/lib/queryCache";
import { Maybe } from "@/types";
import { AccountResponse } from "@/types/api";
import { HomeStackParamList } from "@/types/navigation";

/**
 * `none`: no invitation token in the text (nothing is shown); `failed`: the user has seen why;
 * `declined`: the invitation is for another account and the user keeps the current one.
 */
export type InvitationResult = "none" | "activated" | "failed" | "declined";

type UserContextProps = {
  user: Maybe<AccountResponse>;
  isAuthed: boolean;
  isLoading: boolean;
  /** The account is being fetched while (older) account data is already shown. */
  isRefreshing: boolean;
  refetch: <T>(
    options?: (RefetchOptions & RefetchQueryFilters<T>) | undefined
  ) => Promise<QueryObserverResult<Maybe<AccountResponse>>>;
  /**
   * Activates the account with the token in an invitation (link or scanned QR code text).
   * An invitation that was used before for the account on this phone counts as activated.
   * When another account is active on this phone, the user is asked first.
   */
  activateInvitation: (text: string) => Promise<InvitationResult>;
};

/** Set once the Google Play install referrer has been read, so it is used only on the first start. */
const INSTALL_REFERRER_CHECKED_KEY = "install_referrer_checked";

export const UserContext = createContext<UserContextProps>({
  user: null,
  isAuthed: false,
  isLoading: true,
  isRefreshing: false,
  async refetch<T>(_options?: (RefetchOptions & RefetchQueryFilters<T>) | undefined) {
    return {} as QueryObserverResult<Maybe<AccountResponse>>;
  },
  async activateInvitation(_text: string) {
    return "none" as const;
  },
});

export default function UserProvider({ children }: PropsWithChildren<unknown>) {
  const { user, isAuthed, isLoading, isRefreshing, refetch } = useUser();
  const queryClient = useQueryClient();
  const { mutateAsync: activateAccount } = useActivateAccount();
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp<HomeStackParamList>>();

  // An activation started in this session (from a link, a scan or the install referrer): no second one in parallel.
  const activating = useRef(false);

  /** Switching hides the devices and measurements of the current account, so never without asking. */
  function confirmSwitch(accounts: { current: string; invited: string }): Promise<boolean> {
    return new Promise(resolve => {
      Alert.alert(
        t("providers.user_provider.switch_account.title") as string,
        t("providers.user_provider.switch_account.message", accounts) as string,
        [
          {
            text: t("providers.user_provider.switch_account.stay", accounts) as string,
            style: "cancel",
            onPress: () => resolve(false),
          },
          { text: t("providers.user_provider.switch_account.switch") as string, onPress: () => resolve(true) },
        ],
        { cancelable: false }
      );
    });
  }

  async function activateWithToken(accountToken: string): Promise<InvitationResult> {
    if (activating.current) return "failed";
    activating.current = true;
    // A token arrived some other way: the install referrer is no longer needed.
    SecureStore.setItemAsync(INSTALL_REFERRER_CHECKED_KEY, "1").catch(() => undefined);

    // A JWT shows which account it is for; for a short code the server tells.
    let invited = accountOf(accountToken);
    try {
      let open = true;
      if (invited === null) {
        const invitation = await fetchInvitation(accountToken);
        invited = String(invitation.account_id);
        open = invitation.state === "open";
      }
      // An invitation that cannot be used any more does not switch: no question, the server's refusal follows below.
      const accounts = open ? accountSwitch(invited, await getAuthToken()) : null;
      if (accounts && !(await confirmSwitch(accounts))) return "declined";

      Burnt.alert({
        title: t("providers.user_provider.activate.title"),
        message: t("providers.user_provider.activate.message") as string,
        preset: "spinner",
        duration: 10,
      });

      const { authorization_token } = await activateAccount({ accountToken });

      Burnt.dismissAllAlerts();
      Burnt.alert({
        title: t("providers.user_provider.activate_success.title"),
        message: t("providers.user_provider.activate_success.message") as string,
        preset: "done",
      });

      await setAuthToken(authorization_token);
      // Another account: forget the data of the previous one (in memory and on the phone).
      queryClient.clear();
      await clearQueryCache();
      await refetch();
      navigation.navigate("HomeScreen");
      return "activated";
    } catch (err) {
      Burnt.dismissAllAlerts();

      const problem = activationProblem(err, invited, await getAuthToken());
      if (problem === "already_active") {
        // The invitation was opened or scanned once more on the same phone: all is well.
        Burnt.alert({
          title: t("providers.user_provider.already_active.title"),
          message: t("providers.user_provider.already_active.message") as string,
          preset: "done",
        });
        refetch();
        navigation.navigate("HomeScreen");
        return "activated";
      }

      const explanation = t(`providers.user_provider.activate_error.${problem}`);
      const alertData = {
        title: t("providers.user_provider.activate_error.title"),
        // The server's own words only help when it is not clear what is wrong.
        message: problem === "invalid" && err ? `${explanation}\n\n${err}` : explanation,
      };

      if (Platform.OS === "android") {
        Alert.alert(alertData.title, alertData.message);
      } else {
        Burnt.alert({
          title: alertData.title,
          message: alertData.message,
          preset: "error",
          duration: 4,
        });
      }
      return "failed";
    } finally {
      activating.current = false;
    }
  }

  async function activateInvitation(text: string): Promise<InvitationResult> {
    const accountToken = invitationTokenFrom(text);
    return accountToken ? activateWithToken(accountToken) : "none";
  }

  // Invitation link (https://energiegedrag.nl/nfh/activate?prod_token=… or nfh://…?prod_token=…) that opened the app.
  // Links without a token (e.g. a plain nfh:// or a development URL) are not activation links: ignored.
  useAppLinks(async link => {
    await activateInvitation(link);
  });

  // Installed from Google Play via the invitation page: the token comes along as install referrer
  // (store link with referrer=prod_token%3D…). Read once, on the first start without an account.
  useEffect(() => {
    if (Platform.OS !== "android" || isLoading || isAuthed) return;
    (async () => {
      try {
        if (await SecureStore.getItemAsync(INSTALL_REFERRER_CHECKED_KEY)) return;
        await SecureStore.setItemAsync(INSTALL_REFERRER_CHECKED_KEY, "1");
        const referrer = await Application.getInstallReferrerAsync();
        await activateInvitation(referrer);
      } catch {
        // Not installed from Google Play (sideloaded APK) or no Play services: the welcome screen explains what to do.
      }
    })();
  }, [isLoading, isAuthed]);

  return (
    <UserContext.Provider value={{ user, isAuthed, isLoading, isRefreshing, refetch, activateInvitation }}>
      {children}
    </UserContext.Provider>
  );
}
