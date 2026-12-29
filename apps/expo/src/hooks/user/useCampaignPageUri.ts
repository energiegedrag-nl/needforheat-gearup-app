import { MANUAL_URL } from "@env";

import useTranslation from "@/hooks/translation/useTranslation";
import useUser from "@/hooks/user/useUser";

/**
 * The address of a campaign page. The pages come from the campaign (returned by the API with the user); without a
 * campaign, the generic pages on our own manual server (MANUAL_URL) are used.
 */
export default function useCampaignPageUri() {
  const { user } = useUser();
  const { resolvedLanguage } = useTranslation();

  return (page: "info" | "faq" | "privacy") => {
    const base = (user?.campaign?.info_url || `${MANUAL_URL}/campaigns/generic`).replace(/\/+$/, "");
    return `${base}/${page}/${resolvedLanguage ? resolvedLanguage + "/" : ""}`;
  };
}
