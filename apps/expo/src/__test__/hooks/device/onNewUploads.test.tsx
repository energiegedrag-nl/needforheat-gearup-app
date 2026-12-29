import { describe, expect, it, jest } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";

jest.mock("@/api/device", () => ({ fetchDevices: jest.fn() }));
jest.mock("@/hooks/useScreenFocused", () => ({ __esModule: true, default: () => true }));

import { onNewUploads } from "@/hooks/device/useDevices";

describe("onNewUploads", () => {
  it("fetches the intervals of a device again after a new upload, and only of that device", () => {
    const client = new QueryClient();
    client.setQueryData(["device-intervals", "p1"], { uploadS: 10800 });
    client.setQueryData(["device-intervals", "lrm"], { uploadS: 10800 });
    const stale = (name: string) => client.getQueryState(["device-intervals", name])?.isInvalidated;

    const first = [
      { name: "p1", latest_upload: 100 },
      { name: "lrm", latest_upload: 100 },
    ];
    onNewUploads(client, first);
    onNewUploads(client, first);
    expect([stale("p1"), stale("lrm")]).toEqual([false, false]);

    onNewUploads(client, [{ name: "p1", latest_upload: 700 }, first[1]]);
    expect([stale("p1"), stale("lrm")]).toEqual([true, false]);
    client.clear();
  });
});
