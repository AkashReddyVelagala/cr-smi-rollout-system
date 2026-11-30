import { configureStore } from "@reduxjs/toolkit";
import importReducer from "./slices/importSlice";
import plannerReducer from "./slices/plannerSlice";
import crReducer from "./slices/crSlice";

export const store = configureStore({
  reducer: {
    importData: importReducer,
    planner: plannerReducer,
    crs: crReducer,
  },
});
