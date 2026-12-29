import { ProvisionError } from "./provisionError";

/** HTTP statuses of a server without PUT /device/{name}/activation_secret: there the secret does not expire. */
const NOT_SUPPORTED = [404, 405];

/**
 * Let the device activate (once more) with the secret from its QR code. The server ends a secret after it was used,
 * so pairing again, e.g. with another Wi-Fi network, needs this. Called just before the Wi-Fi credentials are sent:
 * the device then activates right away, and a scan that is not finished does not leave a usable secret behind.
 *
 * Without it the device would go online but be refused by the server, so a failure stops provisioning ("server").
 */
export async function renewSecret(renew: () => Promise<void>): Promise<void> {
  try {
    await renew();
  } catch (err: unknown) {
    const status = (err as { status?: number } | null)?.status;
    if (status !== undefined && NOT_SUPPORTED.includes(status)) return;
    throw new ProvisionError("server", err instanceof Error ? err.message : String(err));
  }
}
