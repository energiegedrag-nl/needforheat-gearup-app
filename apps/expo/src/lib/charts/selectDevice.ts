/**
 * The device the measurements screen shows: the chosen one as long as the account has it, else the first. The screen
 * stays mounted, so it kept the name of a device that had been replaced (flashed again and paired under a new name)
 * and stayed empty until the app was restarted (23-12-2026).
 */
export function selectDevice<T extends { name: string }>(devices: T[] | undefined, chosen: string | undefined): string | undefined {
  if (!devices?.length) return chosen; // not known yet, or offline: keep the choice
  return devices.some(d => d.name === chosen) ? chosen : devices[0].name;
}
