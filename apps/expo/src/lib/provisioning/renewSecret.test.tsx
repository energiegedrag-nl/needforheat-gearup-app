import { toProvisionError } from "./provisionError";
import { renewSecret } from "./renewSecret";

const httpError = (status: number) => Object.assign(new Error(`status ${status}`), { status });

describe("renewSecret", () => {
  it("goes on after the server renewed the secret", async () => {
    const renew = jest.fn().mockResolvedValue(undefined);
    await expect(renewSecret(renew)).resolves.toBeUndefined();
    expect(renew).toHaveBeenCalledTimes(1);
  });

  it("goes on with an older server, where secrets do not expire", async () => {
    await expect(renewSecret(() => Promise.reject(httpError(404)))).resolves.toBeUndefined();
    await expect(renewSecret(() => Promise.reject(httpError(405)))).resolves.toBeUndefined();
  });

  it("stops before the Wi-Fi credentials when the server refuses or cannot be reached", async () => {
    for (const err of [httpError(401), httpError(403), httpError(500), new Error("Network request failed")]) {
      await expect(renewSecret(() => Promise.reject(err))).rejects.toMatchObject({ kind: "server" });
    }
  });

  it("keeps its kind, so the screen shows the server message and does not wait for a measurement", async () => {
    const err = await renewSecret(() => Promise.reject(new Error("Timed out after 10 seconds."))).catch(e => e);
    expect(toProvisionError(err, "credentials").kind).toBe("server");
  });
});
