import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { Plus, Search, Eye, RotateCcw, Loader2 } from "lucide-react";
import {
  fetchCrListData,
  fetchCrDetail,
  setCrFilter,
  resetCrFilters,
  clearActiveCrDetail,
  dismissCrBanner,
} from "../../store/slices/crSlice";
import { fetchPlannerData } from "../../store/slices/plannerSlice";
import PlanCrModal from "../planner/PlanCrModal";
import CrDetailModal from "./CrDetailModal";

export default function CrListPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { crs, executions, sites, filters, loading, banner } = useSelector(
    (state) => state.crs,
  );
  const [isCreateCrOpen, setIsCreateCrOpen] = useState(false);
  const [preselectedExecutionId, setPreselectedExecutionId] = useState(null);

  const [selectedCrId, setSelectedCrId] = useState(null);

  useEffect(() => {
    dispatch(fetchCrListData());
    dispatch(fetchPlannerData());
  }, [dispatch]);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => {
      dispatch(dismissCrBanner());
    }, 4000);
    return () => clearTimeout(timer);
  }, [banner, dispatch]);

  const handleOpenCrModal = async (rawCr, targetExecutionId = null) => {
    const cr = rawCr?.summary ?? rawCr;
    const targetId = cr?.id ?? cr?.crId;
    dispatch(clearActiveCrDetail());
    setPreselectedExecutionId(targetExecutionId);
    setSelectedCrId(targetId);
    if (targetId) {
      await dispatch(fetchCrDetail(targetId));
    }
  };

  const handleCloseCrModal = () => {
    setSelectedCrId(null);
    setPreselectedExecutionId(null);
    dispatch(clearActiveCrDetail());
  };

  // Enrich each CR row with aggregated Site, Rack, Node counts, and Open SRs
  const enrichedCrs = useMemo(() => {
    return crs.map((rawCr) => {
      const cr = rawCr.summary ?? rawCr;
      const crId = cr.id ?? cr.crId;
      const crNodes = executions.filter(
        (e) =>
          (crId && String(e.crId) === String(crId)) ||
          e.crNumber === cr.crNumber,
      );
      const siteNames = Array.from(
        new Set(crNodes.map((n) => n.siteName).filter(Boolean)),
      );
      const rackNames = Array.from(
        new Set(crNodes.map((n) => n.rackName).filter(Boolean)),
      );
      const nodeTypes = Array.from(
        new Set(crNodes.map((n) => n.nodeType).filter(Boolean)),
      );

      const totalNodes = cr.totalNodes ?? crNodes.length;
      const completedNodes =
        cr.completedNodes ??
        crNodes.filter((n) => n.postCheckStatus === "PASS").length;
      const failedNodes = crNodes.filter(
        (n) =>
          n.preCheckStatus === "FAIL" ||
          n.upgradeStatus === "FAIL" ||
          n.postCheckStatus === "FAIL",
      ).length;
      const openSrCount = cr.openSrCount ?? failedNodes;

      return {
        ...cr,
        crNodes,
        siteNames,
        rackNames,
        nodeTypes,
        totalNodes,
        completedNodes,
        openSrCount,
      };
    });
  }, [crs, executions]);

  const activeModalCr = useMemo(
    () =>
      enrichedCrs.find(
        (c) => String(c.id ?? c.crId) === String(selectedCrId),
      ) || null,
    [enrichedCrs, selectedCrId],
  );

  // Auto-open CR modal when redirected from Rollout Planner with state
  useEffect(() => {
    if (location.state?.action === "UPDATE_CR" && enrichedCrs.length > 0) {
      const matched = enrichedCrs.find(
        (c) =>
          (location.state.crId &&
            String(c.id ?? c.crId) === String(location.state.crId)) ||
          (location.state.crNumber && c.crNumber === location.state.crNumber),
      );
      if (matched) {
        const targetId = matched.id ?? matched.crId;
        dispatch(clearActiveCrDetail());
        setPreselectedExecutionId(location.state.executionId || null);
        setSelectedCrId(targetId);
        if (targetId) dispatch(fetchCrDetail(targetId));

        // Clear router state so subsequent saves/refetches don't re-open the modal
        navigate(location.pathname, { replace: true, state: null });
      }
    }
  }, [location.state, location.pathname, enrichedCrs, dispatch, navigate]);

  const filteredCrs = useMemo(() => {
    return enrichedCrs.filter((cr) => {
      if (filters.status !== "ALL" && cr.status !== filters.status)
        return false;
      if (filters.site !== "ALL" && !cr.siteNames.includes(filters.site))
        return false;
      if (
        filters.nodeType !== "ALL" &&
        !cr.nodeTypes.includes(filters.nodeType)
      )
        return false;
      if (
        filters.startDate &&
        cr.scheduledDate &&
        cr.scheduledDate < filters.startDate
      )
        return false;
      if (
        filters.endDate &&
        cr.scheduledDate &&
        cr.scheduledDate > filters.endDate
      )
        return false;
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase();
        const match =
          cr.crNumber?.toLowerCase().includes(q) ||
          cr.title?.toLowerCase().includes(q) ||
          cr.ownerName?.toLowerCase().includes(q) ||
          cr.siteNames.some((s) => s.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [enrichedCrs, filters]);

  const renderCrStatusBadge = (status) => {
    const val = (status || "PLANNED").toUpperCase();
    if (val === "COMPLETED")
      return <span className="badge badge-success">Completed</span>;
    if (val === "FAILED")
      return <span className="badge badge-danger">Failed</span>;
    if (val === "IN_PROGRESS")
      return <span className="badge badge-info">In Progress</span>;
    if (val === "SCHEDULED")
      return <span className="badge badge-warning">Scheduled</span>;
    return <span className="badge badge-neutral">Planned</span>;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {banner && (
        <div
          className={`fixed top-4 right-4 lg:right-68 z-60 max-w-md w-full p-4 rounded-xl border shadow-lg flex items-center justify-between gap-4 text-sm font-medium transition-all ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => dispatch(dismissCrBanner())}
            className="text-xs underline opacity-75 hover:opacity-100 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header & Filter Card */}
      <div className="app-card overflow-hidden">
        <div className="app-card-header flex-wrap gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Change Requests Registry ({filteredCrs.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any CR to inspect target nodes, update execution status,
              raise SRs, or view audit logs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateCrOpen(true)}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" /> Create CR
          </button>
        </div>

        {/* Multi-Criteria Filter Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center gap-3 ">
          <div className="relative min-w-52.5">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search CR ID, title, owner..."
              value={filters.search}
              onChange={(e) =>
                dispatch(setCrFilter({ search: e.target.value }))
              }
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span>From:</span>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                dispatch(setCrFilter({ startDate: e.target.value }))
              }
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white cursor-pointer"
            />
            <span>To:</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                dispatch(setCrFilter({ endDate: e.target.value }))
              }
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white cursor-pointer"
            />
          </div>

          <span className="text-xs text-slate-600">Site:</span>
          <select
            value={filters.site}
            onChange={(e) => dispatch(setCrFilter({ site: e.target.value }))}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white cursor-pointer"
          >
            <option value="ALL"> All</option>
            {sites.map((s) => (
              <option key={s.id} value={s.siteCode}>
                {s.siteCode}
              </option>
            ))}
          </select>

          <span className="text-xs text-slate-600">Status:</span>
          <select
            value={filters.status}
            onChange={(e) => dispatch(setCrFilter({ status: e.target.value }))}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white cursor-pointer"
          >
            <option value="ALL">All</option>
            <option value="PLANNED">Planned</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>

          <span className="text-xs text-slate-600">Node Type:</span>
          <select
            value={filters.nodeType}
            onChange={(e) =>
              dispatch(setCrFilter({ nodeType: e.target.value }))
            }
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white cursor-pointer"
          >
            <option value="ALL">All</option>
            <option value="SPINE">SPINE</option>
            <option value="LEAF">LEAF</option>
            <option value="SWITCH">SWITCH</option>
            <option value="CM">CM</option>
            <option value="MASTER">MASTER</option>
            <option value="WORKER">WORKER</option>
            <option value="SMF">SMF</option>
            <option value="KVM">KVM</option>
            <option value="UPF">UPF</option>
            <option value="CIMC">CIMC</option>
          </select>

          <button
            type="button"
            onClick={() => dispatch(resetCrFilters())}
            className="ml-auto text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
          </button>
        </div>

        {/* CR Table */}
        <div className="table-wrapper">
          {loading ? (
            <div className="py-16 flex flex-col items-center text-slate-500 text-sm">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
              Loading Change Requests...
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>CR ID</th>
                  <th>Title / Owner</th>
                  <th>Target Site &amp; Racks</th>
                  <th>Planned Window</th>
                  <th>Nodes (Done / Total)</th>
                  <th>Open SRs</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCrs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-center py-12 text-sm text-slate-500"
                    >
                      No Change Requests match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredCrs.map((cr) => {
                    const pct =
                      cr.totalNodes > 0
                        ? Math.round((cr.completedNodes / cr.totalNodes) * 100)
                        : 0;

                    return (
                      <tr
                        key={cr.id ?? cr.crNumber}
                        onClick={() => handleOpenCrModal(cr)}
                        className="cursor-pointer hover:bg-blue-50/40"
                      >
                        <td className="font-mono font-bold text-blue-600">
                          {cr.crNumber}
                        </td>
                        <td>
                          <div className="font-semibold text-slate-900">
                            {cr.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            Owner: {cr.ownerName || "—"}
                          </div>
                        </td>
                        <td>
                          <div className="font-semibold text-slate-800 text-xs">
                            {cr.siteNames.join(", ") || "—"}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {cr.rackNames.length > 0
                              ? `Racks: ${cr.rackNames.join(", ")}`
                              : "—"}
                          </div>
                        </td>
                        <td className="text-xs text-slate-600">
                          <div className="font-mono font-medium">
                            {cr.scheduledDate || "—"}
                          </div>
                          {cr.windowStart && (
                            <div className="text-[11px] text-slate-400">
                              {new Date(cr.windowStart).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                              {cr.windowEnd
                                ? ` – ${new Date(
                                    cr.windowEnd,
                                  ).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}`
                                : ""}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-slate-200 rounded-full h-1.5">
                              <div
                                className="bg-blue-600 h-1.5 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-semibold text-slate-700">
                              {cr.completedNodes}/{cr.totalNodes} ({pct}%)
                            </span>
                          </div>
                        </td>
                        <td>
                          {cr.openSrCount > 0 ? (
                            <span className="badge badge-danger">
                              {cr.openSrCount}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">0</span>
                          )}
                        </td>
                        <td>{renderCrStatusBadge(cr.status)}</td>
                        <td
                          className="text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenCrModal(cr)}
                            className="btn-secondary text-xs py-1 px-2.5 inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" /> View /
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create CR Modal (Reuses PlanCrModal) */}
      <PlanCrModal
        isOpen={isCreateCrOpen}
        onClose={() => {
          setIsCreateCrOpen(false);
          dispatch(fetchCrListData());
        }}
        defaultDate={new Date().toISOString().slice(0, 10)}
      />

      {/* CR Details, Status Update, Raise SR & Audit Log Modal */}
      {activeModalCr && (
        <CrDetailModal
          key={activeModalCr.id ?? activeModalCr.crId}
          crSummary={activeModalCr}
          nodes={activeModalCr.crNodes || []}
          initialExecutionId={preselectedExecutionId}
          onClose={handleCloseCrModal}
        />
      )}
    </div>
  );
}
