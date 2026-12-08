import { describe, expect, it, vi } from "vitest";
import { singleFlight } from "../single-flight";

describe("singleFlight", () => {
  it("shares one in-flight call between concurrent callers", async () => {
    let resolve!: (v: number) => void;
    const fn = vi.fn(() => new Promise<number>((r) => (resolve = r)));
    const run = singleFlight(fn);

    const a = run();
    const b = run();
    resolve(7);

    expect(await a).toBe(7);
    expect(await b).toBe(7);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("allows a new call once the previous one settled (including after a rejection)", async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce("ok");
    const run = singleFlight(fn);

    await expect(run()).rejects.toThrow("boom");
    await expect(run()).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
