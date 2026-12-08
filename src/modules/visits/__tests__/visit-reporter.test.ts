// import { describe, expect, it, vi } from "vitest";
// import { createVisitReporter, isRetryableError, localQueueStorage, QUEUE_KEY, type QueueStorage } from "../visit-reporter";
// import type { VisitPayload } from "../visits.types";
// import { fakeLocalStorage } from "@/modules/auth/__tests__/helpers";

// const v = (n: number): VisitPayload => ({ path: `/p${n}`, sessionId: "s1", occurredAt: "2026-12-05T10:00:00.000Z" });
// const offline = { status: 0, code: "NETWORK_ERROR", message: "offline" };
// const rejected = { status: 422, code: "VALIDATION_ERROR", message: "bad" };

// function memoryStorage(initial: VisitPayload[] = []): QueueStorage & { items: VisitPayload[] } {
//   const s = { items: initial, load: () => [...s.items], save: (i: VisitPayload[]) => void (s.items = [...i]) };
//   return s;
// }

// function setup(over: Partial<Parameters<typeof createVisitReporter>[0]> = {}, initial: VisitPayload[] = []) {
//   const storage = memoryStorage(initial);
//   const send = vi.fn(async () => {});
//   const sendBatch = vi.fn(async () => {});
//   const reporter = createVisitReporter({ send, sendBatch, storage, isRetryable: isRetryableError, ...over });
//   return { storage, send, sendBatch, reporter };
// }

// describe("createVisitReporter · reporting", () => {
//   it("sends immediately and keeps nothing queued on success", async () => {
//     const { reporter, send, storage } = setup();
//     await reporter.report(v(1));
//     expect(send).toHaveBeenCalledWith(v(1));
//     expect(storage.items).toEqual([]);
//   });

//   it("queues the view (with its original timestamp) when offline", async () => {
//     const { reporter, storage } = setup({ send: vi.fn().mockRejectedValue(offline) });
//     await reporter.report(v(1));
//     expect(storage.items).toEqual([v(1)]);
//   });

//   it("queues on rate limiting and server errors, but drops views the server rejects as invalid", async () => {
//     const a = setup({ send: vi.fn().mockRejectedValue({ status: 429, code: "TOO_MANY_REQUESTS", message: "x" }) });
//     await a.reporter.report(v(1));
//     expect(a.storage.items).toHaveLength(1);

//     const b = setup({ send: vi.fn().mockRejectedValue({ status: 503, code: "SERVICE_UNAVAILABLE", message: "x" }) });
//     await b.reporter.report(v(1));
//     expect(b.storage.items).toHaveLength(1);

//     const c = setup({ send: vi.fn().mockRejectedValue(rejected) });
//     await c.reporter.report(v(1));
//     expect(c.storage.items).toEqual([]);
//   });

//   it("catches up on the backlog after a successful send", async () => {
//     const { reporter, sendBatch, storage } = setup({}, [v(1), v(2)]);
//     await reporter.report(v(3));
//     await vi.waitFor(() => expect(sendBatch).toHaveBeenCalledWith([v(1), v(2)]));
//     await vi.waitFor(() => expect(storage.items).toEqual([]));
//   });

//   it("never lets the queue grow past its cap (oldest are discarded)", async () => {
//     const { reporter, storage } = setup({ send: vi.fn().mockRejectedValue(offline), maxQueue: 3 });
//     for (let i = 1; i <= 5; i++) await reporter.report(v(i));
//     expect(storage.items.map((x) => x.path)).toEqual(["/p3", "/p4", "/p5"]);
//   });
// });

// describe("createVisitReporter · flush", () => {
//   it("sends the backlog in batches of at most 50", async () => {
//     const backlog = Array.from({ length: 120 }, (_, i) => v(i));
//     const { reporter, sendBatch, storage } = setup({}, backlog);
//     await reporter.flush();
//     expect(sendBatch.mock.calls.map((c) => (c[0] as unknown as VisitPayload[]).length)).toEqual([50, 50, 20]);
//     expect(storage.items).toEqual([]);
//   });

//   it("keeps the whole backlog when still offline", async () => {
//     const { reporter, storage, sendBatch } = setup({ sendBatch: vi.fn().mockRejectedValue(offline) }, [v(1), v(2)]);
//     await reporter.flush();
//     expect(storage.items).toEqual([v(1), v(2)]);
//     expect(sendBatch).toHaveBeenCalledTimes(1);
//   });

//   it("drops a batch the server rejects so one bad item cannot block the queue forever", async () => {
//     const sendBatch = vi.fn().mockRejectedValueOnce(rejected).mockResolvedValue(undefined);
//     const { reporter, storage } = setup({ sendBatch, batchSize: 1 }, [v(1), v(2)]);
//     await reporter.flush();
//     expect(sendBatch).toHaveBeenCalledTimes(2);
//     expect(storage.items).toEqual([]);
//   });

//   it("runs one flush at a time", async () => {
//     let release!: () => void;
//     const sendBatch = vi.fn(() => new Promise<void>((r) => (release = r)));
//     const { reporter } = setup({ sendBatch }, [v(1)]);
//     const a = reporter.flush();
//     const b = reporter.flush();
//     release();
//     await Promise.all([a, b]);
//     expect(sendBatch).toHaveBeenCalledTimes(1);
//   });

//   it("keeps views queued while a flush is in flight", async () => {
//     let release!: () => void;
//     const sendBatch = vi.fn(() => new Promise<void>((r) => (release = r)));
//     const { reporter, storage } = setup({ sendBatch, send: vi.fn().mockRejectedValue(offline) }, [v(1)]);
//     const flushing = reporter.flush();
//     await reporter.report(v(2)); // goes offline-queued during the flush
//     release();
//     // the late arrival must survive the first batch's cleanup and be sent by the same flush
//     sendBatch.mockResolvedValue(undefined);
//     await flushing;
//     expect(sendBatch).toHaveBeenCalledTimes(2);
//     expect(sendBatch).toHaveBeenLastCalledWith([v(2)]);
//     expect(storage.items).toEqual([]);
//   });
// });

// describe("isRetryableError", () => {
//   it("retries transport problems, throttling and 5xx only", () => {
//     expect(isRetryableError(offline)).toBe(true);
//     expect(isRetryableError({ status: 429, code: "TOO_MANY_REQUESTS", message: "" })).toBe(true);
//     expect(isRetryableError({ status: 502, code: "INTERNAL_ERROR", message: "" })).toBe(true);
//     expect(isRetryableError(rejected)).toBe(false);
//     expect(isRetryableError(new Error("boom"))).toBe(false);
//   });
// });

// describe("localQueueStorage", () => {
//   it("round-trips through localStorage and clears the key when empty", () => {
//     vi.stubGlobal("localStorage", fakeLocalStorage());
//     const s = localQueueStorage();
//     s.save([v(1)]);
//     expect(localStorage.getItem(QUEUE_KEY)).toContain("/p1");
//     expect(s.load()).toEqual([v(1)]);
//     s.save([]);
//     expect(localStorage.getItem(QUEUE_KEY)).toBeNull();
//     vi.unstubAllGlobals();
//   });

//   it("treats corrupt data as an empty queue", () => {
//     const ls = fakeLocalStorage();
//     ls.setItem(QUEUE_KEY, "{not json");
//     vi.stubGlobal("localStorage", ls);
//     expect(localQueueStorage().load()).toEqual([]);
//     ls.setItem(QUEUE_KEY, JSON.stringify([{ nope: 1 }, v(2)]));
//     expect(localQueueStorage().load()).toEqual([v(2)]);
//     vi.unstubAllGlobals();
//   });
// });
