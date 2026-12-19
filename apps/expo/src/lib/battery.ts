/**
 * Battery state of a device from its own measurements (generic firmware, M5Stack CoreInk):
 * - `battery_remaining__h`: hours left on battery, only in rounds on battery; with a BatteryBASE it includes what the
 *   AAA cells can still put into the LiPo (generic firmware #batterybase);
 * - `battery_voltage__V`: in every round, so a round without hours left was on USB (or while a BatteryBASE charged);
 * - `bbase_cells__V`: only with a BatteryBASE.
 * The levels are the firmware's (BatteryMonitor::LevelFor): at most 24 h left "day", 6 h "today", 1 h "critical".
 */

export const BATTERY_PROPERTIES = {
  remaining: "battery_remaining__h",
  voltage: "battery_voltage__V",
  cells: "bbase_cells__V",
  charge: "bbase_charge__A",
} as const;

export type LatestValue = { time: number; value: number };
export type BatteryInput = Partial<Record<keyof typeof BATTERY_PROPERTIES, LatestValue>>;

export type BatteryLevel = "usb" | "ok" | "day" | "today" | "critical";

export type BatteryStatus = {
  level: BatteryLevel;
  hours?: number; // hours left; undefined on USB
  batteryBase: boolean; // a BatteryBASE with AAA cells: new cells help, not only USB
  charging: boolean; // the BatteryBASE was charging the LiPo in the latest round
  time: number; // the round this is about (unix s)
};

/** A charge current above this means the BatteryBASE charges (as in the firmware: half of C/10). */
const CHARGING_ABOVE_A = 0.003;
/** Measurements of one round share their time; allow a little for rounding. */
const SAME_ROUND_S = 60;

export function batteryLevel(hours: number): BatteryLevel {
  if (hours <= 1) return "critical";
  if (hours <= 6) return "today";
  if (hours <= 24) return "day";
  return "ok";
}

/** Undefined when the device does not report its battery (no voltage), e.g. a device type without a battery. */
export function batteryStatus(latest: BatteryInput): BatteryStatus | undefined {
  const { remaining, voltage, cells, charge } = latest;
  if (!voltage) return undefined;
  const time = voltage.time;
  const batteryBase = !!cells && Math.abs(cells.time - time) <= SAME_ROUND_S;
  const charging = batteryBase && !!charge && Math.abs(charge.time - time) <= SAME_ROUND_S && charge.value > CHARGING_ABOVE_A;
  if (!remaining || remaining.time < time - SAME_ROUND_S || !Number.isFinite(remaining.value)) {
    // No hours left in the latest round: on USB, or the BatteryBASE was charging (then the LiPo voltage says nothing).
    return { level: "usb", batteryBase, charging, time };
  }
  return { level: batteryLevel(remaining.value), hours: remaining.value, batteryBase, charging, time };
}

/** Whether to warn the participant: a day or less left. */
export function batteryNeedsAttention(status: BatteryStatus | undefined): boolean {
  return !!status && (status.level === "day" || status.level === "today" || status.level === "critical");
}

/** "±18 h" style amounts as the device shows them: whole days from 48 h, else whole hours. */
export function batteryAmount(hours: number): { unit: "days" | "hours" | "less"; count: number } {
  if (hours >= 48) return { unit: "days", count: Math.round(hours / 24) };
  if (hours >= 2) return { unit: "hours", count: Math.round(hours) };
  return { unit: "less", count: 2 };
}
