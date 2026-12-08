import { combineSlices } from "@reduxjs/toolkit";
import { api } from "@/core/api/api";
import { authSlice } from "@/modules/auth";
import { pricingSlice } from "@/modules/pricing";
import { waitlistSlice } from "@/modules/waitlist";
import { investorsSlice } from "@/modules/investors";
import { activitySlice } from "@/modules/activity";

/**
 * Composition root for state. Each module that owns client state contributes its slice here (one entry per module).
 * Modules never import this file; they only use the typed hooks in `./hooks`.
 */
export const rootReducer = combineSlices(api, authSlice, pricingSlice, waitlistSlice, investorsSlice, activitySlice);
export type RootState = ReturnType<typeof rootReducer>;
