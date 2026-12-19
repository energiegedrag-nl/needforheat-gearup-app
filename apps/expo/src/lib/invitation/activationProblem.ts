import { getJwtPayload } from "../../utils/jwt";

/**
 * Why activating with an invitation did not work:
 * - `already_active`: the invitation was used before, for the account that is active on this phone: nothing is wrong;
 * - `used`: the invitation was used before, on another phone or before the app was installed again;
 * - `unreachable`: no usable answer from the server, so the invitation may still be fine;
 * - `invalid`: the server refuses the invitation.
 */
export type ActivationProblem = "already_active" | "used" | "unreachable" | "invalid";

/** The account a token belongs to, or null when the token is missing or cannot be read. */
function accountOf(token: string | null | undefined): string | null {
  try {
    const { sub } = getJwtPayload(token ?? null);
    return sub === undefined || sub === null ? null : String(sub);
  } catch {
    return null;
  }
}

export function activationProblem(
  error: unknown,
  invitationToken: string,
  currentToken: string | null | undefined
): ActivationProblem {
  const { status, message } = (error ?? {}) as { status?: number; message?: string };
  if (status === undefined || status >= 500) return "unreachable";
  if (!/already activated/i.test(message ?? "")) return "invalid";

  const invited = accountOf(invitationToken);
  return invited !== null && invited === accountOf(currentToken) ? "already_active" : "used";
}
