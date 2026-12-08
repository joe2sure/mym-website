// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { errorEnvelope, okEnvelope, renderWithStore } from "@/test/render";
import { WaitlistAdmin } from "../components/waitlist-admin";
import type { WaitlistEntry } from "../waitlist.types";

const entry = (over: Partial<WaitlistEntry> = {}): WaitlistEntry => ({
  id: "w1", clientId: null, email: "ada@example.com", tier: "plus", country: "Nigeria", status: "new", source: "landing_page",
  rev: 1, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", ...over,
});
const page = { page: 1, limit: 15, total: 31, totalPages: 3 };

let fetchMock: ReturnType<typeof vi.fn>;
const requests = () => fetchMock.mock.calls.map((c) => c[0] as Request);
const listRequests = () => requests().filter((r) => r.method === "GET" && new URL(r.url).pathname === "/api/v1/admin/waitlist");

/** Minimal fake API: list, facets, patch, delete. */
function route(items: WaitlistEntry[] = [entry()]) {
  return async (req: Request) => {
    const { pathname } = new URL(req.url);
    if (pathname.endsWith("/facets")) return okEnvelope({ countries: ["Ghana", "Nigeria"] });
    if (req.method === "PATCH") return okEnvelope({ ...items[0], ...(await req.clone().json()), rev: 2 });
    if (req.method === "DELETE") return okEnvelope({ removed: true });
    return okEnvelope(items, page);
  };
}

beforeEach(() => {
  fetchMock = vi.fn(route());
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("WaitlistAdmin", () => {
  it("shows the server's rows, total and pagination", async () => {
    renderWithStore(<WaitlistAdmin />);
    expect(await screen.findByText("ada@example.com")).toBeTruthy();
    expect(screen.getByText("31 results")).toBeTruthy();
    expect(screen.getByText("Page 1 of 3")).toBeTruthy();
  });

  it("turns filters into API query params and returns to page 1", async () => {
    renderWithStore(<WaitlistAdmin />);
    await screen.findByText("ada@example.com");
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(new URL(listRequests().at(-1)!.url).searchParams.get("page")).toBe("2"));

    await user.selectOptions(screen.getByLabelText("Status"), "invited");
    await waitFor(() => {
      const q = new URL(listRequests().at(-1)!.url).searchParams;
      expect(q.get("status")).toBe("invited");
      expect(q.get("page")).toBe("1");
    });
  });

  it("searches once the person stops typing", async () => {
    renderWithStore(<WaitlistAdmin />);
    await screen.findByText("ada@example.com");
    await userEvent.setup().type(screen.getByLabelText("Search by email…"), "ada");

    await waitFor(() => expect(new URL(listRequests().at(-1)!.url).searchParams.get("search")).toBe("ada"), { timeout: 2000 });
    // typing "ada" must not have produced one request per keystroke
    expect(listRequests().filter((r) => new URL(r.url).searchParams.has("search")).length).toBe(1);
  });

  it("changes a status: instant in the UI, persisted with PATCH", async () => {
    renderWithStore(<WaitlistAdmin />);
    await screen.findByText("ada@example.com");
    const select = screen.getByLabelText("Status for ada@example.com") as HTMLSelectElement;

    await userEvent.setup().selectOptions(select, "invited");

    expect(select.value).toBe("invited");
    const patch = requests().find((r) => r.method === "PATCH")!;
    expect(new URL(patch.url).pathname).toBe("/api/v1/admin/waitlist/w1");
    expect(await patch.clone().json()).toEqual({ status: "invited" });
  });

  it("puts the old status back and explains when the server refuses the change", async () => {
    fetchMock.mockImplementation(async (req: Request) => (req.method === "PATCH" ? errorEnvelope(403, "FORBIDDEN", "Admin access required") : route()(req)));
    renderWithStore(<WaitlistAdmin />);
    await screen.findByText("ada@example.com");
    const select = screen.getByLabelText("Status for ada@example.com") as HTMLSelectElement;

    await userEvent.setup().selectOptions(select, "converted");

    expect((await screen.findByRole("alert")).textContent).toMatch(/admin access required/i);
    await waitFor(() => expect(select.value).toBe("new"));
  });

  it("removes an entry only after confirmation", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    renderWithStore(<WaitlistAdmin />);
    await screen.findByText("ada@example.com");
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(requests().some((r) => r.method === "DELETE")).toBe(false);

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(requests().some((r) => r.method === "DELETE")).toBe(true));
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it("explains an empty result", async () => {
    fetchMock.mockImplementation(async (req: Request) => (new URL(req.url).pathname.endsWith("/facets") ? okEnvelope({ countries: [] }) : okEnvelope([], { ...page, total: 0, totalPages: 1 })));
    renderWithStore(<WaitlistAdmin />);
    expect(await screen.findByText(/no signups match these filters/i)).toBeTruthy();
  });

  it("offers a retry when the list cannot be loaded", async () => {
    let fail = true;
    fetchMock.mockImplementation(async (req: Request) => (fail && new URL(req.url).pathname === "/api/v1/admin/waitlist" ? errorEnvelope(503, "SERVICE_UNAVAILABLE", "Database unavailable") : route()(req)));
    renderWithStore(<WaitlistAdmin />);

    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(within(retry.closest("td")!).getByText(/database unavailable/i)).toBeTruthy();

    fail = false;
    await userEvent.setup().click(retry);
    expect(await screen.findByText("ada@example.com")).toBeTruthy();
  });
});
