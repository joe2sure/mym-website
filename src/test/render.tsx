import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { render } from "@testing-library/react";
import { makeStore } from "@/store/store";
import type { RootState } from "@/store/store";

/** Renders a component inside a fresh Redux store (optionally pre-seeded), like the real StoreProvider does. */
export function renderWithStore(ui: ReactElement, preloadedState?: Partial<RootState>) {
  const store = makeStore(preloadedState);
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

export const jsonResponse = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

export const okEnvelope = (data: unknown, meta?: unknown, status = 200) => jsonResponse(status, { success: true, data, ...(meta ? { meta } : {}) });

export const errorEnvelope = (status: number, code: string, message: string, details?: unknown, headers?: Record<string, string>) =>
  jsonResponse(status, { success: false, error: { code, message, details } }, headers);
