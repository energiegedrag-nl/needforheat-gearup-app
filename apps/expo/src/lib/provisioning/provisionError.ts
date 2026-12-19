/*
 * What went wrong while sending the Wi-Fi network to a device, so the app can say the right thing and choose the next
 * step (21-11: after a wrong Wi-Fi password the device restarts; the next attempt hung on a stale Bluetooth session,
 * the credentials never reached the device, and the app showed both "Wifi" and "Eerste meting" in red).
 *
 * - "wifi":    the device tried the network and failed (wrong password, network not found). It restarts and shows its
 *              QR code again.
 * - "session": the Bluetooth session failed or hung before the credentials were sent. Nothing reached the device;
 *              connect again.
 * - "server":  the server could not be asked to accept the device (renewSecret.ts). Nothing reached the device either.
 * - "unclear": after the credentials were sent, e.g. the device ended the Bluetooth session while it went online.
 *              The device may well be online: wait for its first measurement.
 */
export type ProvisionErrorKind = "wifi" | "session" | "server" | "unclear";

/** Phase in which the error happened: before the credentials were handed to the device, or while/after. */
export type ProvisionPhase = "session" | "credentials";

export class ProvisionError extends Error {
  constructor(
    public kind: ProvisionErrorKind,
    message: string
  ) {
    super(message);
    this.name = "ProvisionError";
  }
}

// Android: ESPConstants.ProvisionFailureReason (AUTH_FAILED, NETWORK_NOT_FOUND);
// iOS: ESPProvisionError descriptions (authentication / network not found).
const WIFI_CREDENTIAL_ERROR = /AUTH_FAILED|NETWORK_NOT_FOUND|authentication|network not found/i;

// The session could not be set up: nothing was sent. A disconnect *after* the credentials is not this: the device
// ends the Bluetooth session itself once it is online (21-11: that showed a red Wi-Fi step while pairing worked).
const SESSION_SETUP_ERROR = /create session|session failed|createSession|No ESP device/i;

export function isWifiCredentialError(message: string): boolean {
  return WIFI_CREDENTIAL_ERROR.test(message);
}

export function classifyProvisionError(message: string, phase: ProvisionPhase): ProvisionErrorKind {
  if (isWifiCredentialError(message)) return "wifi";
  if (phase === "session") return "session";
  return SESSION_SETUP_ERROR.test(message) ? "session" : "unclear";
}

export function toProvisionError(err: unknown, phase: ProvisionPhase): ProvisionError {
  if (err instanceof ProvisionError) return err;
  const message = err instanceof Error ? err.message : String(err);
  return new ProvisionError(classifyProvisionError(message, phase), message);
}
