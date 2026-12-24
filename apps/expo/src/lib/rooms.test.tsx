import en from "../lang/en-US.json";
import nl from "../lang/nl-NL.json";
import { ROOMS, deviceSuffix, hasRoom, roomFor, roomName, withSuffix } from "@/lib/rooms";
import { processDataSources } from "@/utils/tools";

const t = (key: string) => (nl.rooms.names as Record<string, string>)[key.replace("rooms.names.", "")];
const LRM = "nfh-co2-occupancy-scd41-m5coreink-firmware";
const lrm = (name: string, room?: string) => ({ name, type: LRM, room });

describe("rooms", () => {
  it("has a name for every room in both languages", () => {
    for (const lang of [nl, en]) expect(Object.keys(lang.rooms.names)).toEqual([...ROOMS]);
  });

  it("names a room, with its number", () => {
    expect(roomName("bedroom", t)).toBe("Slaapkamer");
    expect(roomName("bedroom_2", t)).toBe("Slaapkamer 2");
    expect(roomName("utility_room", t)).toBe("Bijkeuken");
    for (const none of [undefined, null, "", "emma", "bedroom_1"]) expect(roomName(none, t)).toBeUndefined();
  });

  it("numbers a second room of the same kind", () => {
    const devices = [lrm("776B-1", "bedroom"), lrm("776B-2"), lrm("776B-3", "bedroom_2")];
    expect(roomFor("bedroom", devices[1], devices)).toBe("bedroom_3");
    expect(roomFor("kitchen", devices[1], devices)).toBe("kitchen");
    expect(roomFor("bedroom", devices[2], devices)).toBe("bedroom_2"); // it keeps its own
    expect(roomFor("bedroom", devices[1], [devices[1]])).toBe("bedroom");
  });

  it("tells devices of one type apart", () => {
    const one = [lrm("776B-54A3B8"), { name: "4F45-979798", type: "nfh-p1-reader-firmware" }];
    expect(deviceSuffix("776B-54A3B8", one, t)).toBeUndefined();
    const two = [...one, lrm("776B-2DEF4C", "kitchen")];
    expect(deviceSuffix("776B-54A3B8", two, t)).toBe("54A3B8");
    expect(deviceSuffix("776B-2DEF4C", two, t)).toBe("Keuken");
    expect(deviceSuffix("4F45-979798", two, t)).toBeUndefined();
    expect(withSuffix("Woonkamermodule", "Keuken")).toBe("Woonkamermodule · Keuken");
    expect(hasRoom(LRM)).toBe(true);
    expect(hasRoom("nfh-p1-reader-firmware")).toBe(false);
  });
});

describe("processDataSources", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const source: any = { id: 1, category: "device_type", item: { ID: 1, Name: LRM }, order: 1, precedes: null };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const list: any = { id: 1, items: [source] };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const device = (name: string, activated_at: number | null, room?: string): any => ({ id: 1, name, type: LRM, activated_at, room });

  it("gives an entry for each device of the type, with its own room", () => {
    const devices = [device("776B-1", 100, "living_room"), device("776B-2", 200)];
    const entries = processDataSources(source, devices, undefined, undefined, list);
    expect(entries.map(e => [e.name, e.connected, e.room])).toEqual([["776B-1", 2, "living_room"], ["776B-2", 2, undefined]]);
  });

  it("gives one entry without a device", () => {
    const entries = processDataSources(source, [], undefined, undefined, list);
    expect(entries.map(e => [e.name, e.connected])).toEqual([[LRM, 0]]);
  });
});
