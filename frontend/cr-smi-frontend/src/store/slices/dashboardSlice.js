import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/apiClient";

export const fetchDashboardData = createAsyncThunk(
  "dashboard/fetchDashboardData",
  async (siteCode = "ALL", { rejectWithValue }) => {
    try {
      const params = siteCode && siteCode !== "ALL" ? { siteCode } : {};
      const [kpiRes, sitesRes] = await Promise.all([
        apiClient.get("/dashboard/kpis", { params }),
        apiClient.get("/topology/sites"),
      ]);
      return {
        kpis: kpiRes.data,
        sites: sitesRes.data || [],
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState: {
    kpis: {
      activeCrs: 0,
      nodesPlanned: 0,
      openSrs: 0,
      overallRate: 100.0,
      manualRate: 100.0,
      singleClickRate: 100.0,
      statusSplit: {
        Upgraded: 0,
        "Pre-check Passed": 0,
        Planned: 0,
        Failed: 0,
      },
      breakdown: [],
      recentCrs: [],
    },
    sites: [],
    selectedSite: "ALL",
    dateRange: "ALL",
    loading: false,
    error: null,
  },
  reducers: {
    setDashboardSiteFilter: (state, action) => {
      state.selectedSite = action.payload;
    },
    setDashboardDateRange: (state, action) => {
      state.dateRange = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardData.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.kpis) {
          state.kpis = action.payload.kpis;
          state.kpis.breakdown = action.payload.kpis.nodeTypeBreakdown || [];
        }
        state.sites = action.payload.sites;
      })
      .addCase(fetchDashboardData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setDashboardSiteFilter, setDashboardDateRange } =
  dashboardSlice.actions;
export default dashboardSlice.reducer;
