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

/**
 * The account active on this phone and the one the invitation is for, when these differ; null when they are the same,
 * when there is no account on this phone yet, or when a token cannot be read.
 */
export function accountSwitch(
  invitationToken: string,
  currentToken: string | null | undefined
): { current: string; invited: string } | null {
  const current = accountOf(currentToken);
  const invited = accountOf(invitationToken);
  return current !== null && invited !== null && current !== invited ? { current, invited } : null;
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
