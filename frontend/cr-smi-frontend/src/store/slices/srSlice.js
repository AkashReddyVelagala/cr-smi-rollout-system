import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/apiClient";

export const fetchSrTrackingData = createAsyncThunk(
  "srs/fetchSrTrackingData",
  async (_, { rejectWithValue }) => {
    try {
      const [srsRes, crsRes, execRes] = await Promise.all([
        apiClient.get("/srs"),
        apiClient.get("/crs"),
        apiClient.get("/planner/executions"),
      ]);
      return {
        srs: srsRes.data || [],
        crs: crsRes.data || [],
        executions: execRes.data || [],
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const fetchSrDetail = createAsyncThunk(
  "srs/fetchSrDetail",
  async (srId, { rejectWithValue }) => {
    try {
      const [detailRes, historyRes] = await Promise.all([
        apiClient.get(`/srs/${srId}`),
        apiClient.get(`/srs/${srId}/history`),
      ]);
      return {
        summary: detailRes.data,
        auditLogs: historyRes.data || [],
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const createServiceRequest = createAsyncThunk(
  "srs/createServiceRequest",
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await apiClient.post("/srs", payload);
      dispatch(fetchSrTrackingData());
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

export const updateServiceRequest = createAsyncThunk(
  "srs/updateServiceRequest",
  async (
    { srId, status, resolutionNotes, performedBy = "Operations Engineer" },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const { data } = await apiClient.patch(`/srs/${srId}`, {
        status,
        comment: resolutionNotes,
        performedBy,
      });
      dispatch(fetchSrTrackingData());
      dispatch(fetchSrDetail(srId));
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

const srSlice = createSlice({
  name: "srs",
  initialState: {
    srs: [],
    crs: [],
    executions: [],
    activeSrDetail: null,
    loading: false,
    loadingDetail: false,
    filters: {
      statusTab: "ALL",
      severity: "ALL",
      search: "",
    },
    banner: null,
  },
  reducers: {
    setSrFilter: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearActiveSrDetail: (state) => {
      state.activeSrDetail = null;
    },
    dismissSrBanner: (state) => {
      state.banner = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSrTrackingData.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchSrTrackingData.fulfilled, (state, action) => {
        state.loading = false;
        state.srs = action.payload.srs;
        state.crs = action.payload.crs;
        state.executions = action.payload.executions;
      })
      .addCase(fetchSrTrackingData.rejected, (state, action) => {
        state.loading = false;
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(fetchSrDetail.pending, (state) => {
        state.loadingDetail = true;
      })
      .addCase(fetchSrDetail.fulfilled, (state, action) => {
        state.loadingDetail = false;
        state.activeSrDetail = action.payload;
      })
      .addCase(fetchSrDetail.rejected, (state, action) => {
        state.loadingDetail = false;
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(createServiceRequest.fulfilled, (state, action) => {
        state.banner = {
          type: "success",
          text: `Service Request ${action.payload?.srNumber || ""} created.`,
        };
      })
      .addCase(createServiceRequest.rejected, (state, action) => {
        state.banner = { type: "error", text: action.payload };
      })
      .addCase(updateServiceRequest.fulfilled, (state) => {
        state.banner = {
          type: "success",
          text: "Service Request updated and logged.",
        };
      })
      .addCase(updateServiceRequest.rejected, (state, action) => {
        state.banner = { type: "error", text: action.payload };
      });
  },
});

export const { setSrFilter, clearActiveSrDetail, dismissSrBanner } =
  srSlice.actions;
export default srSlice.reducer;
