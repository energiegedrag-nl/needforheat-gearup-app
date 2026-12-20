import { getJwtPayload } from "../../utils/jwt";

/**
 * Why activating with an invitation did not work:
 * - `already_active`: the invitation was used before, for the account that is active on this phone: nothing is wrong;
 * - `used`: the invitation was used before, on another phone or before the app was installed again;
 * - `expired`: the invitation was not used in time;
 * - `unreachable`: no usable answer from the server, so the invitation may still be fine;
 * - `invalid`: the server refuses the invitation.
 */
export type ActivationProblem = "already_active" | "used" | "expired" | "unreachable" | "invalid";

/**
 * The account a token belongs to, or null when the token is missing or cannot be read. An invitation with a short code
 * does not show it: the server tells (api/account, fetchInvitation).
 */
export function accountOf(token: string | null | undefined): string | null {
  try {
    const { sub } = getJwtPayload(token ?? null);
    return sub === undefined || sub === null ? null : String(sub);
  } catch {
    return null;
  }
}

/**
 * The account active on this phone and the one the invitation is for, when these differ; null when they are the same,
 * when there is no account on this phone yet, or when either is not known.
 */
export function accountSwitch(
  invited: string | null,
  currentToken: string | null | undefined
): { current: string; invited: string } | null {
  const current = accountOf(currentToken);
  return current !== null && invited !== null && current !== invited ? { current, invited } : null;
}

export function activationProblem(
  error: unknown,
  invited: string | null,
  currentToken: string | null | undefined
): ActivationProblem {
  const { status, message } = (error ?? {}) as { status?: number; message?: string };
  if (status === undefined || status >= 500) return "unreachable";
  if (/invitation expired/i.test(message ?? "")) return "expired";
  if (!/already activated/i.test(message ?? "")) return "invalid";
  return invited !== null && invited === accountOf(currentToken) ? "already_active" : "used";
}

/**
 * True when the server refused this phone's own account token (401): another phone took over with a new invitation,
 * the access was ended (phone lost), or it expired. Asking again does not help; a new invitation does.
 */
export function isAccessLost(error: unknown): boolean {
  return (error as { status?: unknown } | null | undefined)?.status === 401;
}
