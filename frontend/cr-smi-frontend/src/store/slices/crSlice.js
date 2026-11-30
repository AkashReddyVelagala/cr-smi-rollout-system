import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/apiClient";

export const fetchCrListData = createAsyncThunk(
  "crs/fetchCrListData",
  async (_, { rejectWithValue }) => {
    try {
      const [crsRes, execRes, sitesRes] = await Promise.all([
        apiClient.get("/crs"),
        apiClient.get("/planner/executions"),
        apiClient.get("/topology/sites"),
      ]);
      return {
        crs: crsRes.data || [],
        executions: execRes.data || [],
        sites: sitesRes.data || [],
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const fetchCrDetail = createAsyncThunk(
  "crs/fetchCrDetail",
  async (crId, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get(`/crs/${crId}`);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const updateCrStatus = createAsyncThunk(
  "crs/updateCrStatus",
  async (
    {
      crId,
      status,
      executionMode,
      reason,
      performedBy = "Operations Engineer",
    },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const { data } = await apiClient.patch(`/crs/${crId}/status`, {
        status,
        executionMode,
        reason,
        performedBy,
      });
      dispatch(fetchCrListData());
      dispatch(fetchCrDetail(crId));
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const updateNodeStageFromCr = createAsyncThunk(
  "crs/updateNodeStageFromCr",
  async (
    {
      crId,
      executionId,
      stage,
      status,
      overrideGuard = false,
      reason,
      performedBy = "Operations Engineer",
    },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const payload = {
        preCheckStatus: stage === "PRE_CHECK" ? status : null,
        upgradeStatus: stage === "UPGRADE" ? status : null,
        postCheckStatus: stage === "POST_CHECK" ? status : null,
        overrideGuard,
        reason,
        performedBy,
      };
      const { data } = await apiClient.patch(
        `/planner/executions/${executionId}`,
        payload,
      );
      dispatch(fetchCrListData());
      if (crId) dispatch(fetchCrDetail(crId));
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const appendCrAuditLog = createAsyncThunk(
  "crs/appendCrAuditLog",
  async (
    { crId, reason, performedBy = "Operations Engineer" },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const { data } = await apiClient.post(`/crs/${crId}/notes`, {
        reason,
        performedBy,
      });
      dispatch(fetchCrDetail(crId));
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const raiseSrFromCr = createAsyncThunk(
  "crs/raiseSrFromCr",
  async (srPayload, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/srs", srPayload);
      dispatch(fetchCrListData());
      if (srPayload.crId) dispatch(fetchCrDetail(srPayload.crId));
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

const crSlice = createSlice({
  name: "crs",
  initialState: {
    crs: [],
    executions: [],
    sites: [],
    activeCrDetail: null,
    loading: false,
    loadingDetail: false,
    filters: {
      search: "",
      startDate: "",
      endDate: "",
      site: "ALL",
      status: "ALL",
      nodeType: "ALL",
    },
    banner: null,
  },
  reducers: {
    setCrFilter: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetCrFilters: (state) => {
      state.filters = {
        search: "",
        startDate: "",
        endDate: "",
        site: "ALL",
        status: "ALL",
        nodeType: "ALL",
      };
    },
    clearActiveCrDetail: (state) => {
      state.activeCrDetail = null;
    },
    dismissCrBanner: (state) => {
      state.banner = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCrListData.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCrListData.fulfilled, (state, action) => {
        state.loading = false;
        state.crs = action.payload.crs;
        state.executions = action.payload.executions;
        state.sites = action.payload.sites;
      })
      .addCase(fetchCrListData.rejected, (state, action) => {
        state.loading = false;
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(fetchCrDetail.pending, (state) => {
        state.loadingDetail = true;
      })
      .addCase(fetchCrDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        state.activeCrDetail = action.payload;
      })
      .addCase(fetchCrDetail.rejected, (state, action) => {
        state.loadingDetail = false;
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(updateCrStatus.fulfilled, (state) => {
        state.banner = {
          type: "success",
          text: "CR status updated and logged.",
        };
      })
      .addCase(updateCrStatus.rejected, (state, action) => {
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(updateNodeStageFromCr.fulfilled, (state) => {
        state.banner = {
          type: "success",
          text: "Node execution stage updated.",
        };
      })
      .addCase(updateNodeStageFromCr.rejected, (state, action) => {
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(appendCrAuditLog.fulfilled, (state) => {
        state.banner = { type: "success", text: "Audit log entry added." };
      })
      .addCase(appendCrAuditLog.rejected, (state, action) => {
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(raiseSrFromCr.fulfilled, (state, action) => {
        state.banner = {
          type: "success",
          text: `Service Request ${action.payload?.srNumber || ""} raised and linked.`,
        };
      })
      .addCase(raiseSrFromCr.rejected, (state, action) => {
        state.banner = { type: "error", text: action.payload };
      });
  },
});

export const {
  setCrFilter,
  resetCrFilters,
  clearActiveCrDetail,
  dismissCrBanner,
} = crSlice.actions;

export default crSlice.reducer;
