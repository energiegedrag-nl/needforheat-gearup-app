import { API_URL } from "@env";

import { BASE_FETCH_HEADERS, FETCH_HEADERS, getAuthToken } from "@/constants";
import { activateAccountSchema, cloudFeedSchema, invitationSchema } from "@/types/api";
import { handleRequestErrors } from "@/utils/handleRequestErrors";
import { getJwtPayload } from "@/utils/jwt";

/** Which account an invitation with a short code is for, and whether it can still be used. */
export async function fetchInvitation(code: string) {
  const response = await fetch(`${API_URL}/account/invitation`, {
    headers: {
      ...BASE_FETCH_HEADERS,
      Authorization: `Bearer ${code}`,
    },
  });

  const data = await handleRequestErrors(response);
  return invitationSchema.parse(await data.json());
}

export async function activateAccount(accountToken: string) {
  const response = await fetch(`${API_URL}/account/activate`, {
    headers: {
      ...BASE_FETCH_HEADERS,
      Authorization: `Bearer ${accountToken}`,
    },
    method: "POST",
    body: JSON.stringify({}),
  });

  const data = await handleRequestErrors(response);
  const jsonData = await data.json();
  return activateAccountSchema.parse(jsonData);
}

export async function fetchCloudFeeds() {
  const subject = getJwtPayload(await getAuthToken()).sub;
  const response = await fetch(`${API_URL}/account/${subject}/cloud_feed`, {
    ...(await FETCH_HEADERS()),
  });
  const data = await handleRequestErrors(response);
  const jsonData = await data.json();
  // An account without cloud feeds gets null (an empty Go slice), not []: that is an empty list, not an error.
  return cloudFeedSchema.parse(jsonData ?? []);
}

export async function activateCloudFeed({ cloudFeedId, authCode }: { cloudFeedId: number; authCode: string }) {
  const subject = getJwtPayload(await getAuthToken()).sub;
  const response = await fetch(`${API_URL}/account/${subject}/cloud_feed`, {
    ...(await FETCH_HEADERS()),
    method: "POST",
    body: JSON.stringify({ cloud_feed_id: cloudFeedId, auth_grant_token: authCode }),
  });

  await handleRequestErrors(response);
}
