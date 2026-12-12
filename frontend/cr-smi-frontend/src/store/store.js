import { configureStore } from "@reduxjs/toolkit";
import importReducer from "./slices/importSlice";
import plannerReducer from "./slices/plannerSlice";
import crReducer from "./slices/crSlice";
import srReducer from "./slices/srSlice";
import dashboardReducer from "./slices/dashboardSlice";

export const store = configureStore({
  reducer: {
    importData: importReducer,
    planner: plannerReducer,
    crs: crReducer,
    srs: srReducer,
    dashboard: dashboardReducer,
  },
});
