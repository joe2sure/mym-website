// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { errorEnvelope, okEnvelope, renderWithStore } from "@/test/render";
import { WaitlistForm } from "../components/waitlist-form";

let fetchMock: ReturnType<typeof vi.fn>;
const lastBody = async () => (fetchMock.mock.calls.at(-1)![0] as Request).clone().json();

beforeEach(() => {
  fetchMock = vi.fn(async () => okEnvelope({ joined: true, email: "ada@example.com", tier: "plus", country: "Nigeria" }, undefined, 201));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function fillAndSubmit(email = "ada@example.com") {
  const user = userEvent.setup();
  await user.type(screen.getByPlaceholderText("you@email.com"), email);
  await user.click(screen.getByRole("button", { name: /join the waitlist/i }));
}

describe("WaitlistForm", () => {
  it("submits the chosen plan and country and confirms using the server's reply", async () => {
    renderWithStore(<WaitlistForm />);
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Plan"), "gold");
    await user.selectOptions(screen.getByLabelText("Country"), "Ghana");
    await fillAndSubmit();

    expect(await screen.findByText(/you.re on the list/i)).toBeTruthy();
    expect(screen.getByText(/ada@example\.com/)).toBeTruthy();
    expect(await lastBody()).toEqual({ email: "ada@example.com", tier: "gold", country: "Ghana" });
  });

  it("shows the server's validation message next to the email field", async () => {
    fetchMock.mockResolvedValue(errorEnvelope(422, "VALIDATION_ERROR", "Validation failed", [{ path: "email", message: "Enter a valid email address" }]));
    renderWithStore(<WaitlistForm />);
    await fillAndSubmit("not-an-email");

    expect(await screen.findByText("Enter a valid email address")).toBeTruthy();
    expect(screen.queryByText(/you.re on the list/i)).toBeNull();
  });

  it("explains rate limiting and lets the person retry", async () => {
    fetchMock.mockResolvedValue(errorEnvelope(429, "TOO_MANY_REQUESTS", "Too many signups from this network — try again later", undefined, { "Retry-After": "600" }));
    renderWithStore(<WaitlistForm />);
    await fillAndSubmit();

    expect((await screen.findByRole("alert")).textContent).toMatch(/too many signups.*600s/i);
    expect((screen.getByRole("button", { name: /join the waitlist/i }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("reports an unreachable server in plain language", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderWithStore(<WaitlistForm />);
    await fillAndSubmit();

    expect((await screen.findByRole("alert")).textContent).toMatch(/can.t reach the server/i);
  });

  it("sends the honeypot only when something filled it", async () => {
    const { container } = renderWithStore(<WaitlistForm />);
    fireEvent.change(container.querySelector('input[name="website"]')!, { target: { value: "spam.example" } });
    await fillAndSubmit();

    await screen.findByText(/you.re on the list/i);
    expect(await lastBody()).toMatchObject({ website: "spam.example" });
  });

  it("does nothing without an email", async () => {
    renderWithStore(<WaitlistForm />);
    await userEvent.setup().click(screen.getByRole("button", { name: /join the waitlist/i }));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
