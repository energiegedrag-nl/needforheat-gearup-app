import { useMutation, useQueryClient } from "@tanstack/react-query";

import { setDeviceOwnName } from "@/api/device";

export default function useSetDeviceOwnName() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setDeviceOwnName,
    // The list only (exact), not ["devices", name]: see ProvisionScreen.
    onSuccess: () => queryClient.invalidateQueries(["devices"], { exact: true }),
  });
}
