import { describe, expect, it } from "@jest/globals";

import { selectDevice } from "./selectDevice";

const devices = [{ name: "4F45-979798" }, { name: "1234-ABCDEF" }];

describe("the device on the measurements screen", () => {
  it("is the first one until another is chosen", () => {
    expect(selectDevice(devices, undefined)).toBe("4F45-979798");
    expect(selectDevice(devices, "1234-ABCDEF")).toBe("1234-ABCDEF");
  });

  it("moves on when the chosen device is no longer in the account", () => {
    expect(selectDevice(devices, "776B-979798")).toBe("4F45-979798");
  });

  it("stays while the devices are not known", () => {
    expect(selectDevice(undefined, "776B-979798")).toBe("776B-979798");
    expect(selectDevice([], undefined)).toBeUndefined();
  });
});
