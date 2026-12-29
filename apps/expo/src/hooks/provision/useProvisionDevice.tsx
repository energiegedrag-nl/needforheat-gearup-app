import { useState } from "react";

import { renewActivationSecret } from "@/api/device";
import { ProvisionErrorKind, toProvisionError } from "@/lib/provisioning/provisionError";
import { renewSecret } from "@/lib/provisioning/renewSecret";
import { disconnect, provision } from "@/utils/espProvisioning";
import { withTimeout } from "@/utils/withTimeout";

/** Seconds for the request that lets the device activate with the secret from its QR code. */
const RENEW_SECRET_TIMEOUT_S = 10;

export default function useProvisionDevice(deviceName: string, activationSecret: string) {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [status, setStatus] = useState<string | null>(null);
  const [isError, setIsError] = useState<boolean>(false);
  const [errorKind, setErrorKind] = useState<ProvisionErrorKind | null>(null);
  const isSuccess = status === "success" && !isLoading;

  // No wifiNetworks invalidation after success: the Wi-Fi screen is still mounted under this one, so it would scan
  // again over Bluetooth while the device has already closed the connection, and after the retries show
  // "error loading Wi-Fi networks" over a pairing that went fine. The Wi-Fi screen scans anew when it opens.

  const provisionDevice = (networkName: string, password?: string) => {
    resetState();

    // Safety net: provision() has its own time-outs per phase (10 s + 45 s); never leave the user waiting longer.
    renewSecret(() =>
      withTimeout(RENEW_SECRET_TIMEOUT_S, renewActivationSecret({ name: deviceName, activationSecret }))
    )
      .catch((err: unknown) => {
        disconnect(); // "retry" starts with a fresh Bluetooth session
        throw err;
      })
      .then(() => withTimeout(60, provision(networkName, password)))
      .then(result => setStatus(result))
      .catch(onProvisioningError)
      .finally(() => setIsLoading(false));
  };

  const onProvisioningError = (err: unknown) => {
    const error = toProvisionError(err, "credentials");
    setStatus(error.message);
    setErrorKind(error.kind);
    setIsError(true);
  };

  const resetState = () => {
    setIsLoading(true);
    setIsError(false);
    setErrorKind(null);
    setStatus(null);
  };

  const isWifiError = isError && errorKind === "wifi";

  return {
    provisionDevice,
    isLoading,
    isError,
    isSuccess,
    isWifiError,
    errorKind,
    status,
  };
}
