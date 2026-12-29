import { base32Decode, isSwitchedOffQr, parseProvisioningQr, sameDevice } from "./qrCode";

// Same vectors as needforheat-generic-firmware test/host/provisioning_code_test.cpp (computed with Python).
describe("provisioning QR v2", () => {
  it("reads a 64-bit PoP", () => {
    expect(parseProvisioningQr("NFH:EENCWPCNLYASGRLHRGV4333G")).toEqual({
      ver: "v2",
      name: "1A2B-3C4D5E",
      pop: "81985529216486895",
      transport: "ble",
    });
  });
  it("reads a legacy 32-bit DAT", () => {
    expect(parseProvisioningQr("NFH:EENCWPCNLYAAAAAAXNAOMTJV")?.pop).toBe("3141592653");
  });
  it("accepts a typed code: lower case, dashes, 0 for O", () => {
    expect(parseProvisioningQr("nfh: eenc-wpcn-lyaa-aaaa-xna0-mtjv")?.name).toBe("1A2B-3C4D5E");
  });
  it("rejects a typo through the checksum", () => {
    expect(parseProvisioningQr("NFH:EENCWPCNLYAAAAAAXNAOMTJW")).toBeNull();
  });
  it("rejects other content", () => {
    expect(parseProvisioningQr("https://energiegedrag.nl")).toBeNull();
    expect(parseProvisioningQr("")).toBeNull();
  });
  it("decodes the RFC 4648 vector", () => {
    expect(String.fromCharCode(...(base32Decode("MZXW6YTBOI") ?? []))).toBe("foobar");
  });
});

describe("QR code of a device that is switched off", () => {
  it("recognises the link on the screen, which is no pairing code", () => {
    expect(isSwitchedOffQr("HTTPS://ENERGIEGEDRAG.NL/NFH/4F45")).toBe(true);
    expect(parseProvisioningQr("HTTPS://ENERGIEGEDRAG.NL/NFH/4F45")).toBeNull();
  });
  it("does not take a pairing code or an invitation for it", () => {
    expect(isSwitchedOffQr("NFH:EENCWPCNLYASGRLHRGV4333G")).toBe(false);
    expect(isSwitchedOffQr("https://energiegedrag.nl/nfh/activate?prod_token=K7MQ4XRT9WDH2CJP")).toBe(false);
  });
});

describe("provisioning QR v1 (JSON)", () => {
  it("still reads the old format", () => {
    const json = '{\n"ver":"v1",\n"name":"1A2B-3C4D5E",\n"pop":"3141592653",\n"transport":"ble"\n}';
    expect(parseProvisioningQr(json)).toEqual({ ver: "v1", name: "1A2B-3C4D5E", pop: "3141592653", transport: "ble" });
  });
  it("rejects incomplete JSON", () => {
    expect(parseProvisioningQr('{"name":"x"}')).toBeNull();
  });
});

describe("sameDevice", () => {
  it("accepts the same name", () => expect(sameDevice("FE2E-979798", "FE2E-979798")).toBe(true));
  it("accepts a renamed device type (twomes → nfh)", () => expect(sameDevice("FE2E-979798", "776B-979798")).toBe(true));
  it("ignores case", () => expect(sameDevice("fe2e-979798", "776B-979798")).toBe(true));
  it("refuses another device", () => expect(sameDevice("FE2E-979798", "776B-979799")).toBe(false));
  it("refuses an archived or odd name", () => expect(sameDevice("FE2E-979798~20261120-225610", "776B-979798")).toBe(false));
});
