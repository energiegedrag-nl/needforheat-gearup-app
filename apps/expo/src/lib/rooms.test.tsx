import en from "../lang/en-US.json";
import nl from "../lang/nl-NL.json";
import { ROOMS, cleanOwnName, deviceSuffix, eachOfTypeFirst, hasRoom, isRepeat, roomFor, roomName, timesInList, withSuffix } from "./rooms";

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

  it("shows the own name of a device instead of its room or number", () => {
    const p1 = (name: string, own_name?: string) => ({ name, type: "nfh-p1-reader-firmware", own_name });
    const devices = [p1("4F45-979798"), p1("4F45-54A274", "Testmodule"), { ...lrm("776B-1", "attic"), own_name: "Zolder links" }];
    expect(devices.map(d => deviceSuffix(d.name, devices, t))).toEqual(["979798", "Testmodule", "Zolder links"]);
    expect(cleanOwnName("  Zolder \n links ")).toBe("Zolder links");
  });

  it("puts each device of a type in front once", () => {
    const p1 = { name: "4F45-979798", type: "nfh-p1-reader-firmware" };
    const devices = [lrm("776B-1"), p1, lrm("776B-2")];
    expect(eachOfTypeFirst(devices, LRM).map(list => list.map(d => d.name))).toEqual([
      ["776B-1", "4F45-979798", "776B-2"],
      ["776B-2", "776B-1", "4F45-979798"],
    ]);
    expect(eachOfTypeFirst(undefined, LRM)).toEqual([]);
  });

  it("keeps a place for each device the campaign still asks for", () => {
    const p1 = { name: "4F45-979798", type: "nfh-p1-reader-firmware" };
    const names = (wanted: number) =>
      eachOfTypeFirst([p1, lrm("776B-1")], LRM, wanted).map(list => list.map(d => d.name));
    expect(names(1)).toEqual([["776B-1", "4F45-979798"]]);
    expect(names(3)).toEqual([["776B-1", "4F45-979798"], ["4F45-979798"], ["4F45-979798"]]);
    expect(eachOfTypeFirst(undefined, LRM, 2)).toEqual([[], []]);
  });

  it("counts a device type that is in the list more than once", () => {
    const source = (category: string, Name: string) => ({ category, item: { Name } });
    const items = [source("device_type", LRM), source("energy_query_type", "q"), source("device_type", LRM), source("energy_query_type", "q")];
    expect(items.map(i => timesInList(i, items))).toEqual([2, 1, 2, 1]);
    expect(items.map(i => isRepeat(i, items))).toEqual([false, false, true, false]);
  });
});
