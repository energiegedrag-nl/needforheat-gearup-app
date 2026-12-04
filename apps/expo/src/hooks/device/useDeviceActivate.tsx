import { useMutation, useQueryClient } from "@tanstack/react-query";

import { activateDevice } from "@/api/device";

export default function useDeviceActivate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: activateDevice,
    onSuccess: args => {
      // Invalidate the devices query to trigger a refetch
      // The list only (exact), not ["devices", name]: see ProvisionScreen.
      queryClient.invalidateQueries(["devices"], { exact: true });
    },
  });
}
