// // @vitest-environment jsdom
// import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// import { cleanup, screen } from "@testing-library/react";
// import userEvent from "@testing-library/user-event";
// import { errorEnvelope, okEnvelope, renderWithStore } from "@/test/render";
// import { ForgotPasswordFlow } from "../components/forgot-password-flow";

// let fetchMock: ReturnType<typeof vi.fn>;
// const bodies = () => Promise.all(fetchMock.mock.calls.map((c) => (c[0] as Request).clone().json()));
// const paths = () => fetchMock.mock.calls.map((c) => new URL((c[0] as Request).url).pathname);

// beforeEach(() => {
//   fetchMock = vi.fn(async (req: Request) =>
//     new URL(req.url).pathname.endsWith("/forgot-password")
//       ? okEnvelope({ requested: true, message: "If that email has an account, a code is on its way." }, undefined, 202)
//       : okEnvelope({ passwordReset: true, reauthenticate: true }),
//   );
//   vi.stubGlobal("fetch", fetchMock);
// });
// afterEach(() => {
//   cleanup();
//   vi.unstubAllGlobals();
// });

// async function requestCode(user = userEvent.setup(), email = "ada@example.com") {
//   await user.type(screen.getByLabelText("Email"), email);
//   await user.click(screen.getByRole("button", { name: "Send code" }));
//   await screen.findByText(/code is on its way/i);
//   return user;
// }

// describe("ForgotPasswordFlow", () => {
//   it("asks for a code, then moves to the code step showing the server's neutral message", async () => {
//     renderWithStore(<ForgotPasswordFlow />);
//     await requestCode();

//     expect(paths()).toEqual(["/api/v1/auth/forgot-password"]);
//     expect(await bodies()).toEqual([{ email: "ada@example.com" }]);
//     expect(screen.getByLabelText("6-digit code")).toBeTruthy();
//     expect((screen.getByRole("button", { name: /resend code in \d+s/i }) as HTMLButtonElement).disabled).toBe(true);
//   });

//   it("resets the password with the code and offers sign-in", async () => {
//     renderWithStore(<ForgotPasswordFlow />);
//     const user = await requestCode();

//     await user.type(screen.getByLabelText("6-digit code"), "48a2590");
//     await user.type(screen.getByLabelText("New password"), "Sup3rSecret!");
//     await user.type(screen.getByLabelText("Confirm new password"), "Sup3rSecret!");
//     await user.click(screen.getByRole("button", { name: "Set new password" }));

//     expect(await screen.findByText("Password updated")).toBeTruthy();
//     expect((await bodies()).at(-1)).toEqual({ email: "ada@example.com", code: "482590", newPassword: "Sup3rSecret!" });
//     expect(screen.getByRole("link", { name: "Go to sign in" }).getAttribute("href")).toBe("/login?notice=password-updated");
//   });

//   it("catches a weak or mismatching password locally, without calling the API", async () => {
//     renderWithStore(<ForgotPasswordFlow />);
//     const user = await requestCode();
//     fetchMock.mockClear();

//     await user.type(screen.getByLabelText("6-digit code"), "123456");
//     await user.type(screen.getByLabelText("New password"), "short");
//     await user.click(screen.getByRole("button", { name: "Set new password" }));
//     expect(await screen.findByText(/at least 8 characters/i)).toBeTruthy();

//     await user.clear(screen.getByLabelText("New password"));
//     await user.type(screen.getByLabelText("New password"), "Sup3rSecret!");
//     await user.type(screen.getByLabelText("Confirm new password"), "Different1");
//     await user.click(screen.getByRole("button", { name: "Set new password" }));
//     expect(await screen.findByText("Passwords don't match")).toBeTruthy();
//     expect(fetchMock).not.toHaveBeenCalled();
//   });

//   it("shows the server's generic message for a wrong or expired code", async () => {
//     renderWithStore(<ForgotPasswordFlow />);
//     const user = await requestCode();
//     fetchMock.mockResolvedValue(errorEnvelope(400, "BAD_REQUEST", "Invalid or expired code"));

//     await user.type(screen.getByLabelText("6-digit code"), "000000");
//     await user.type(screen.getByLabelText("New password"), "Sup3rSecret!");
//     await user.type(screen.getByLabelText("Confirm new password"), "Sup3rSecret!");
//     await user.click(screen.getByRole("button", { name: "Set new password" }));

//     expect((await screen.findByRole("alert")).textContent).toBe("Invalid or expired code");
//     expect(screen.queryByText("Password updated")).toBeNull();
//   });

//   it("stays on the email step and explains when the code request is rate limited", async () => {
//     fetchMock.mockResolvedValue(errorEnvelope(429, "TOO_MANY_REQUESTS", "Too many attempts — try again later", undefined, { "Retry-After": "3000" }));
//     renderWithStore(<ForgotPasswordFlow />);
//     const user = userEvent.setup();
//     await user.type(screen.getByLabelText("Email"), "ada@example.com");
//     await user.click(screen.getByRole("button", { name: "Send code" }));

//     expect((await screen.findByRole("alert")).textContent).toMatch(/too many attempts/i);
//     expect(screen.queryByLabelText("6-digit code")).toBeNull();
//   });

//   it("lets the person go back and use a different email", async () => {
//     renderWithStore(<ForgotPasswordFlow />);
//     const user = await requestCode();
//     await user.click(screen.getByRole("button", { name: "Use a different email" }));
//     expect(screen.getByLabelText("Email")).toBeTruthy();
//   });
// });
