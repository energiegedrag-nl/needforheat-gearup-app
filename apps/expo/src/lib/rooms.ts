/**
 * Where a device is. The server accepts these rooms only (needforheat/device/room.go in needforheat-server-api), a
 * second one of the same kind with a number: bedroom_2. No free text: people would type names, which do not belong in
 * the research data. The most used ones first; the names are in the language files (rooms.*).
 */
export const ROOMS = [
  "living_room",
  "kitchen",
  "bedroom",
  "study",
  "kids_room",
  "dining_room",
  "bathroom",
  "hallway",
  "landing",
  "attic",
  "utility_room",
  "garage",
  "other",
] as const;

const MAX_OF_A_KIND = 9;

export type Device = { name: string; type?: string | null; room?: string | null; own_name?: string | null };

/** As on the server (needforheat/device/ownname.go). */
export const MAX_OWN_NAME_LENGTH = 20;

/** An own name as the server stores it: no spaces around it, single spaces in it. */
export const cleanOwnName = (text: string) => text.trim().replace(/\s+/g, " ");
type Translate = (key: string) => unknown;

/** Device types that measure a room, so that a home can have several of them. A smart meter has no room. */
export function hasRoom(type?: string | null): boolean {
  return !!type && type.includes("occupancy");
}

/** "bedroom_2" in the language of the app: "Slaapkamer 2". Undefined without a room, or for one this app does not know. */
export function roomName(room: string | null | undefined, t: Translate): string | undefined {
  const [, kind, number] = /^([a-z_]*[a-z])(?:_([2-9]))?$/.exec(room ?? "") ?? [];
  if (!kind || !(ROOMS as readonly string[]).includes(kind)) return undefined;
  const name = String(t(`rooms.names.${kind}`));
  return number ? `${name} ${number}` : name;
}

/**
 * The room to store for a device when this kind is chosen: with a number when another device is in a room of that kind
 * already. The device keeps the room it has when that is of this kind.
 */
export function roomFor(kind: string, device: Device, devices: Device[] | undefined): string {
  const own = device.room ?? "";
  if (own === kind || new RegExp(`^${kind}_[2-9]$`).test(own)) return own;
  const taken = new Set((devices ?? []).filter(d => d.name !== device.name).map(d => d.room));
  if (!taken.has(kind)) return kind;
  for (let n = 2; n <= MAX_OF_A_KIND; n++) if (!taken.has(`${kind}_${n}`)) return `${kind}_${n}`;
  return kind;
}

/**
 * What tells a device from the others of its type, after the name of the type: its own name, else its room, else the
 * end of its name (as on its screen) when there are several. Undefined when there is nothing to tell apart.
 */
export function deviceSuffix(name: string | null | undefined, devices: Device[] | undefined, t: Translate): string | undefined {
  const device = devices?.find(d => d.name === name);
  if (!device) return undefined;
  if (device.own_name) return device.own_name;
  const room = roomName(device.room, t);
  if (room) return room;
  const several = (devices ?? []).filter(d => d.type === device.type).length > 1;
  return several ? device.name.split("-").pop() : undefined;
}

export const withSuffix = (name: string, suffix?: string) => (suffix ? `${name} · ${suffix}` : name);

/**
 * The devices of a type, one list for each, with that device in front: what takes the first of a type then shows it.
 * With fewer devices than the campaign asks for (wanted), a list without that type for each one still to add.
 */
export function eachOfTypeFirst<T extends Device>(devices: T[] | undefined, type: string, wanted = 0): T[][] {
  const all = devices ?? [];
  const lists = all.filter(d => d.type === type).map(device => [device, ...all.filter(d => d !== device)]);
  while (lists.length < wanted) lists.push(all.filter(d => d.type !== type));
  return lists;
}

type ListItem = { category: string; item: { Name: string } };

/** How many of this data source the campaign asks for: a device type can be in its list more than once. */
export function timesInList(source: ListItem, items: ListItem[] | undefined): number {
  if (source.category !== "device_type") return 1;
  return Math.max(1, (items ?? []).filter(i => i.category === source.category && i.item.Name === source.item.Name).length);
}

/** Whether this is a repeat of a device type earlier in the list; the first one then stands for all of them. */
export function isRepeat(source: ListItem, items: ListItem[] | undefined): boolean {
  if (source.category !== "device_type") return false;
  const first = (items ?? []).find(i => i.category === source.category && i.item.Name === source.item.Name);
  return first !== undefined && first !== source;
}
