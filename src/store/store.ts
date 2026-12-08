import { configureStore } from "@reduxjs/toolkit";
import { api } from "@/core/api/api";
import { rootReducer, type RootState } from "./root-reducer";

/** A factory, not a singleton: Next.js renders on the server per request, so state must never be shared between requests. */
export const makeStore = (preloadedState?: Partial<RootState>) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
export type { RootState };
