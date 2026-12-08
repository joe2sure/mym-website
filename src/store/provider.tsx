"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { setupListeners } from "@reduxjs/toolkit/query";
import { makeStore } from "./store";

export function StoreProvider({ children }: { children: ReactNode }) {
  // Lazy initial state = created once per mounted tree (and once per server render), never shared across requests.
  const [store] = useState(() => makeStore());

  // Enables `refetchOnReconnect` / `refetchOnFocus` for RTK Query.
  useEffect(() => setupListeners(store.dispatch), [store]);

  return <Provider store={store}>{children}</Provider>;
}
