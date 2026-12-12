import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { Plus, Search, Eye, Loader2 } from "lucide-react";
import {
  fetchSrTrackingData,
  fetchSrDetail,
  setSrFilter,
  clearActiveSrDetail,
  dismissSrBanner,
} from "../../store/slices/srSlice";
import RaiseSrModal from "./RaiseSrModal";
import SrDetailModal from "./SrDetailModal";

const STATUS_TABS = ["ALL", "OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"];

export default function SrTrackingPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const { srs, filters, loading, banner } = useSelector((state) => state.srs);

  const [selectedSrId, setSelectedSrId] = useState(null);
  const [raiseModalContext, setRaiseModalContext] = useState(() => {
    if (location.state?.action !== "RAISE_SR") return null;
    const { crId, nodeId, nodeName, siteName, rackName, failureStage } =
      location.state;
    return {
      crId: crId || "",
      nodeId: nodeId || "",
      defaultSummary: nodeName
        ? `${failureStage || "Rollout"} check failed on ${nodeName} (${siteName || ""} / ${rackName || ""})`
        : "",
    };
  });

  const [isRaiseOpen, setIsRaiseOpen] = useState(
    () => location.state?.action === "RAISE_SR",
  );

  useEffect(() => {
    dispatch(fetchSrTrackingData());
  }, [dispatch]);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => dispatch(dismissSrBanner()), 4000);
    return () => clearTimeout(t);
  }, [banner, dispatch]);

  // Only clear router history state once consumed (no setState inside effect)
  useEffect(() => {
    if (location.state?.action === "RAISE_SR") {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const handleOpenDetail = async (sr) => {
    const id = sr.id ?? sr.srId;
    dispatch(clearActiveSrDetail());
    setSelectedSrId(id);
    if (id) {
      await dispatch(fetchSrDetail(id));
    }
  };

  const handleCloseDetail = () => {
    setSelectedSrId(null);
    dispatch(clearActiveSrDetail());
  };

  const filteredSrs = useMemo(() => {
    return srs.filter((sr) => {
      if (filters.statusTab !== "ALL" && sr.status !== filters.statusTab)
        return false;
      if (filters.severity !== "ALL" && sr.severity !== filters.severity)
        return false;
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase();
        const match =
          sr.srNumber?.toLowerCase().includes(q) ||
          sr.crNumber?.toLowerCase().includes(q) ||
          sr.summary?.toLowerCase().includes(q) ||
          sr.nodeName?.toLowerCase().includes(q) ||
          sr.siteName?.toLowerCase().includes(q) ||
          sr.assignedEngineer?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [srs, filters]);

  const activeModalSr = useMemo(
    () =>
      srs.find((s) => String(s.id ?? s.srId) === String(selectedSrId)) || null,
    [srs, selectedSrId],
  );

  const renderSeverityBadge = (sev) => {
    const val = (sev || "S3").toUpperCase();
    if (val === "S1" || val === "S2")
      return <span className="badge badge-danger">{val}</span>;
    if (val === "S3") return <span className="badge badge-warning">{val}</span>;
    return <span className="badge badge-neutral">{val}</span>;
  };

  const renderStatusBadge = (status) => {
    const val = (status || "OPEN").toUpperCase();
    if (val === "RESOLVED" || val === "CLOSED")
      return <span className="badge badge-success">{val}</span>;
    if (val === "INVESTIGATING")
      return <span className="badge badge-warning">{val}</span>;
    return <span className="badge badge-danger">{val}</span>;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {banner && (
        <div
          className={`fixed top-18 right-4 lg:right-4 z-60 max-w-md w-full p-4 rounded-xl border shadow-lg flex items-center justify-between gap-4 text-sm font-medium transition-all ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => dispatch(dismissSrBanner())}
            className="text-xs underline opacity-75 hover:opacity-100 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="app-card overflow-hidden">
        <div className="app-card-header flex-wrap gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Service Request (SR) - ({filteredSrs.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track rollout blockers, severity S1–S4 escalations, root cause
              analysis, and resolution status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRaiseModalContext(null);
              setIsRaiseOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" /> Raise SR
          </button>
        </div>

        {/* Status Tabs + Severity & Search Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = filters.statusTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => dispatch(setSrFilter({ statusTab: tab }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tab === "ALL"
                    ? "All"
                    : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-55">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search SR #, CR #, node..."
                value={filters.search}
                onChange={(e) =>
                  dispatch(setSrFilter({ search: e.target.value }))
                }
                className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              />
            </div>
          </div>
        </div>

        {/* SR Table */}
        <div className="table-wrapper">
          {loading ? (
            <div className="py-16 flex flex-col items-center text-slate-500 text-sm">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
              Loading Service Requests...
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>SR ID</th>
                  <th>Severity</th>
                  <th>Linked CR</th>
                  <th>Site / Rack</th>
                  <th>Summary</th>
                  <th>Assigned Engineer</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSrs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-center py-12 text-sm text-slate-500"
                    >
                      No Service Requests match the current filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredSrs.map((sr) => (
                    <tr
                      key={sr.id ?? sr.srNumber}
                      onClick={() => handleOpenDetail(sr)}
                      className="cursor-pointer hover:bg-blue-50/40"
                    >
                      <td className="font-mono font-bold text-red-600">
                        {sr.srNumber}
                      </td>
                      <td>{renderSeverityBadge(sr.severity)}</td>
                      <td className="font-mono font-semibold text-blue-600 text-xs">
                        {sr.crNumber || "—"}
                      </td>
                      <td className="text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">
                            {sr.siteName || "—"}
                          </span>
                        </div>
                        <span className="text-xs text-slate-700">
                          {sr.rackName || "—"} /{" "}
                        </span>
                        <span className="text-xs text-slate-700">
                          {sr.nodeName}
                        </span>
                      </td>
                      <td className="text-xs text-slate-700 max-w-xs truncate">
                        {sr.summary}
                      </td>
                      <td className="text-xs text-slate-600">
                        {sr.assignedEngineer || "—"}
                      </td>
                      <td>{renderStatusBadge(sr.status)}</td>
                      <td
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(sr)}
                          className="btn-secondary text-xs py-1 px-2.5 inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" /> View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <RaiseSrModal
        key={
          raiseModalContext
            ? `${raiseModalContext.crId}-${raiseModalContext.nodeId}`
            : "manual"
        }
        isOpen={isRaiseOpen}
        initialContext={raiseModalContext}
        onClose={() => setIsRaiseOpen(false)}
      />

      {activeModalSr && (
        <SrDetailModal
          key={activeModalSr.id ?? activeModalSr.srId}
          srSummary={activeModalSr}
          onClose={handleCloseDetail}
        />
      )}
    </div>
  );
}
