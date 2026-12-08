// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { errorEnvelope, okEnvelope, renderWithStore } from "@/test/render";
import { InvestorForm } from "../components/investor-form";

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn(async () => okEnvelope({ submitted: true, name: "Kwame Owusu", wantsDemo: true }, undefined, 201));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByPlaceholderText("Full name"), "Kwame Owusu");
  await user.type(screen.getByPlaceholderText("Fund / firm"), "EchoVC Partners");
  await user.type(screen.getByPlaceholderText("you@fund.com"), "kwame@echo.vc");
}

describe("InvestorForm", () => {
  it("submits every field (including ticket size and demo request) and thanks the investor by name", async () => {
    renderWithStore(<InvestorForm />);
    const user = userEvent.setup();
    await fill(user);
    await user.selectOptions(screen.getByLabelText("Ticket size"), "$1M–$2M");
    await user.click(screen.getByRole("button", { name: /request the deck/i }));

    expect(await screen.findByText(/thanks, kwame owusu/i)).toBeTruthy();
    expect(screen.getByText(/demo time/i)).toBeTruthy();
    expect(await (fetchMock.mock.calls[0][0] as Request).clone().json()).toEqual({
      name: "Kwame Owusu", fund: "EchoVC Partners", email: "kwame@echo.vc", requestedAmount: "$1M–$2M", wantsDemo: true,
    });
  });

  it("omits the demo promise when no demo was requested", async () => {
    fetchMock.mockResolvedValue(okEnvelope({ submitted: true, name: "Kwame Owusu", wantsDemo: false }, undefined, 201));
    renderWithStore(<InvestorForm />);
    const user = userEvent.setup();
    await fill(user);
    await user.click(screen.getByLabelText(/live product demo/i));
    await user.click(screen.getByRole("button", { name: /request the deck/i }));

    expect(await screen.findByText(/thanks, kwame owusu/i)).toBeTruthy();
    expect(screen.queryByText(/demo time/i)).toBeNull();
  });

  it("shows field-level validation from the server", async () => {
    fetchMock.mockResolvedValue(errorEnvelope(422, "VALIDATION_ERROR", "Validation failed", [{ path: "email", message: "Enter a valid email address" }]));
    renderWithStore(<InvestorForm />);
    const user = userEvent.setup();
    await fill(user);
    await user.click(screen.getByRole("button", { name: /request the deck/i }));

    expect(await screen.findByText("Enter a valid email address")).toBeTruthy();
  });
});
