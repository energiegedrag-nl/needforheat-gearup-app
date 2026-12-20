import { describe, expect, it } from "@jest/globals";
import { encode } from "base-64";

import { accountOf, accountSwitch, activationProblem, isAccessLost } from "./activationProblem";

const token = (sub: string, kind: string) => `h.${encode(JSON.stringify({ sub, kind }))}.s`;
const INVITED = "7";
const error = (message: string, status?: number) => Object.assign(new Error(message), { status });
const USED = error("account already activated", 400);

describe("activationProblem", () => {
  it("sees that the invitation belongs to the account on this phone", () => {
    expect(activationProblem(USED, INVITED, token("7", "accountToken"))).toBe("already_active");
  });

  it("sees an invitation used elsewhere", () => {
    expect(activationProblem(USED, INVITED, null)).toBe("used");
    expect(activationProblem(USED, INVITED, token("8", "accountToken"))).toBe("used");
    expect(activationProblem(USED, null, "unreadable")).toBe("used");
  });

  it("does not blame the invitation when the server gives no answer", () => {
    expect(activationProblem(new TypeError("Network request failed"), INVITED, null)).toBe("unreachable");
    expect(activationProblem(error("An unknown error occurred (502).", 502), INVITED, null)).toBe("unreachable");
  });

  it("sees an invitation that was not used in time", () => {
    expect(activationProblem(error("invitation expired", 400), INVITED, null)).toBe("expired");
  });

  it("calls every other refusal invalid", () => {
    expect(activationProblem(error("unauthorized", 401), INVITED, token("7", "accountToken"))).toBe("invalid");
  });
});

describe("accountSwitch", () => {
  it("names both accounts when the invitation is for another one", () => {
    expect(accountSwitch(INVITED, token("3", "accountToken"))).toEqual({ current: "3", invited: "7" });
  });

  it("is null for the same account, without an account, or when the account is not known", () => {
    expect(accountSwitch(INVITED, token("7", "accountToken"))).toBeNull();
    expect(accountSwitch(INVITED, null)).toBeNull();
    expect(accountSwitch(null, token("3", "accountToken"))).toBeNull();
  });
});

describe("accountOf", () => {
  it("reads the account from a token, but not from a short code", () => {
    expect(accountOf(token("7", "accountActivationToken"))).toBe("7");
    expect(accountOf("K7MQ4XRT9WDH2CJP")).toBeNull();
    expect(accountOf(null)).toBeNull();
  });
});

describe("isAccessLost", () => {
  it("is true only when the server refuses the account token", () => {
    expect(isAccessLost(error("unauthorized", 401))).toBe(true);
    expect(isAccessLost(error("not found", 404))).toBe(false);
    expect(isAccessLost(new TypeError("Network request failed"))).toBe(false);
    expect(isAccessLost(null)).toBe(false);
  });
});
