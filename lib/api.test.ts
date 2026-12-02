import { describe, it, expect, vi } from "vitest";
import { api } from "./api";

describe("api client", () => {
  it("throws a descriptive error for failed responses", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500, statusText: "Internal Server Error", json: () => Promise.resolve("Server exploded") });
    vi.stubGlobal("fetch", fetchMock);
    await expect(api("/api/wallet/")).rejects.toThrow("Server exploded");
  });
});
