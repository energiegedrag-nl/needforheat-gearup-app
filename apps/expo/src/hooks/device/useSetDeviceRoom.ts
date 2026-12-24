import { useMutation, useQueryClient } from "@tanstack/react-query";

import { setDeviceRoom } from "@/api/device";

export default function useSetDeviceRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setDeviceRoom,
    // The list only (exact), not ["devices", name]: see ProvisionScreen.
    onSuccess: () => queryClient.invalidateQueries(["devices"], { exact: true }),
  });
}
