import { describe, expect, it } from "@jest/globals";

import { invitationTokenFrom } from "./invitationToken";

const TOKEN = "eyJhbGciOiJFUzI1NiJ9.eyJzdWIiOjF9.c2lnbmF0dXJl_-";

describe("invitationTokenFrom", () => {
  it("reads a short code just the same", () => {
    expect(invitationTokenFrom("https://energiegedrag.nl/nfh/activate?prod_token=K7MQ4XRT9WDH2CJP")).toBe("K7MQ4XRT9WDH2CJP");
    expect(invitationTokenFrom("prod_token=K7MQ4XRT9WDH2CJP")).toBe("K7MQ4XRT9WDH2CJP");
  });

  it("reads the token from the invitation link", () => {
    expect(invitationTokenFrom(`https://energiegedrag.nl/nfh/activate?prod_token=${TOKEN}`)).toBe(TOKEN);
    expect(invitationTokenFrom(`https://energiegedrag.nl/nfh/activate?test_token=${TOKEN}`)).toBe(TOKEN);
  });

  it("reads the token from a link with the app's own scheme", () => {
    expect(invitationTokenFrom(`nfh://activate?prod_token=${TOKEN}`)).toBe(TOKEN);
  });

  it("reads the token from a bare query string such as the install referrer", () => {
    expect(invitationTokenFrom(`prod_token=${TOKEN}`)).toBe(TOKEN);
    expect(invitationTokenFrom(`utm_source=mail&prod_token=${encodeURIComponent(TOKEN)}`)).toBe(TOKEN);
  });

  it("ignores other parameters, a fragment and surrounding whitespace", () => {
    expect(invitationTokenFrom(`  https://energiegedrag.nl/nfh/activate?lang=nl&prod_token=${TOKEN}#start \n`)).toBe(
      TOKEN
    );
  });

  it("prefers prod_token over test_token", () => {
    expect(invitationTokenFrom("x://a?test_token=t&prod_token=p")).toBe("p");
  });

  it("returns null when there is no token", () => {
    expect(invitationTokenFrom(undefined)).toBeNull();
    expect(invitationTokenFrom("")).toBeNull();
    expect(invitationTokenFrom("https://energiegedrag.nl/nfh/")).toBeNull();
    expect(invitationTokenFrom("nfh://")).toBeNull();
    expect(invitationTokenFrom("prod_token=")).toBeNull();
    expect(invitationTokenFrom("utm_source=google-play&utm_medium=organic")).toBeNull();
    expect(invitationTokenFrom("NFH:ABCDEFGHJKLMNPQRSTUVWXYZ234567")).toBeNull();
  });

  it("keeps a value that is not valid percent-encoding", () => {
    expect(invitationTokenFrom("prod_token=abc%zz")).toBe("abc%zz");
  });
});
