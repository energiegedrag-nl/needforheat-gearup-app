import { describe, expect, it } from "@jest/globals";
import { encode } from "base-64";

import { accountSwitch, activationProblem } from "./activationProblem";

const token = (sub: string, kind: string) => `h.${encode(JSON.stringify({ sub, kind }))}.s`;
const INVITATION = token("7", "accountActivationToken");
const error = (message: string, status?: number) => Object.assign(new Error(message), { status });
const USED = error("account already activated", 400);

describe("activationProblem", () => {
  it("sees that the invitation belongs to the account on this phone", () => {
    expect(activationProblem(USED, INVITATION, token("7", "accountToken"))).toBe("already_active");
  });

  it("sees an invitation used elsewhere", () => {
    expect(activationProblem(USED, INVITATION, null)).toBe("used");
    expect(activationProblem(USED, INVITATION, token("8", "accountToken"))).toBe("used");
    expect(activationProblem(USED, "unreadable", "unreadable")).toBe("used");
  });

  it("does not blame the invitation when the server gives no answer", () => {
    expect(activationProblem(new TypeError("Network request failed"), INVITATION, null)).toBe("unreachable");
    expect(activationProblem(error("An unknown error occurred (502).", 502), INVITATION, null)).toBe("unreachable");
  });

  it("calls every other refusal invalid", () => {
    expect(activationProblem(error("unauthorized", 401), INVITATION, token("7", "accountToken"))).toBe("invalid");
  });
});

describe("accountSwitch", () => {
  it("names both accounts when the invitation is for another one", () => {
    expect(accountSwitch(INVITATION, token("3", "accountToken"))).toEqual({ current: "3", invited: "7" });
  });

  it("is null for the same account, without an account, or when a token cannot be read", () => {
    expect(accountSwitch(INVITATION, token("7", "accountToken"))).toBeNull();
    expect(accountSwitch(INVITATION, null)).toBeNull();
    expect(accountSwitch("unreadable", token("3", "accountToken"))).toBeNull();
  });
});
