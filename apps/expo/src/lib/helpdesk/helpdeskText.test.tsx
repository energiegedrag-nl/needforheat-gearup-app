import { describe, expect, it } from "@jest/globals";

import { helpdeskText } from "./helpdeskText";

describe("helpdeskText", () => {
  it("lists the details per section and leaves out empty sections", () => {
    expect(
      helpdeskText("Details", [
        { title: "Participation", details: [{ label: "Participant", value: "3" }] },
        { title: "Devices", details: [] },
        {
          title: "App",
          details: [
            { label: "Version", value: "4.12.0" },
            { label: "Phone", value: "Android 16" },
          ],
        },
      ])
    ).toBe("Details\n\nParticipation\nParticipant: 3\n\nApp\nVersion: 4.12.0\nPhone: Android 16");
  });
});
