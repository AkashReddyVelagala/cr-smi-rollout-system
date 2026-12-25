import { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Server,
  AlertTriangle,
  CheckCircle2,
  Wrench,
  Zap,
  RefreshCw,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import {
  fetchDashboardData,
  setDashboardSiteFilter,
  setDashboardDateRange,
} from "../../store/slices/dashboardSlice";

export default function DashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { kpis, sites, selectedSite, dateRange, loading } = useSelector(
    (state) => state.dashboard,
  );

  useEffect(() => {
    dispatch(fetchDashboardData(selectedSite));
  }, [dispatch, selectedSite]);

  const {
    activeCrs = 0,
    nodesPlanned = 0,
    openSrs = 0,
    overallSuccessRate: overallRate = 100.0,
    manualSuccessRate: manualRate = 100.0,
    singleClickSuccessRate: singleClickRate = 100.0,
    statusSplit = {},
    breakdown = [],
    recentCrs = [],
  } = kpis || {};

  // Donut Chart Segments from statusSplit
  // Donut Chart Segments from statusSplit
  const statusSegments = useMemo(() => {
    const failedCount = Number(statusSplit["Failed"] || 0);
    const total = Number(statusSplit["Total"] || 0);
    const remainingCount = Math.max(
      0,
      total - Number(nodesPlanned || 0) - failedCount,
    );

    const items = [
      {
        label: "Upgraded",
        count: Number(statusSplit["Upgraded"] || 0),
        color: "#10b981", // emerald-500
        badgeClass: "bg-emerald-500",
      },
      {
        label: "Pre-check Passed",
        count: Number(statusSplit["Pre-check Passed"] || 0),
        color: "#3b82f6", // blue-500
        badgeClass: "bg-blue-500",
      },
      {
        label: "Planned",
        count: Number(statusSplit["Planned"] || 0),
        color: "#94a3b8", // slate-400
        badgeClass: "bg-slate-400",
      },
      {
        label: "Failed",
        count: failedCount,
        color: "#ef4444", // red-500
        badgeClass: "bg-red-500",
      },
      {
        label: "Remaining",
        count: remainingCount,
        color: "#e2e8f0", // slate-200
        badgeClass: "bg-slate-200",
      },
    ];

    let cumulativePct = 0;

    const gradientStops = items
      .map((item) => {
        const pct = total > 0 ? (item.count / total) * 100 : 0;
        const start = cumulativePct;
        cumulativePct += pct;
        return `${item.color} ${start.toFixed(1)}% ${cumulativePct.toFixed(1)}%`;
      })
      .join(", ");

    return {
      items,
      total,
      conicGradient:
        total > 0
          ? `conic-gradient(${gradientStops})`
          : "conic-gradient(#e2e8f0 0% 100%)",
    };
  }, [statusSplit, nodesPlanned]);

  // Optional Date Range Filter on recentCrs
  const displayedRecentCrs = useMemo(() => {
    if (dateRange === "ALL") return recentCrs;
    const now = new Date();
    const days = dateRange === "7D" ? 7 : 30;
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 5);
    return recentCrs.filter(
      (cr) => !cr.scheduledDate || cr.scheduledDate >= cutoff,
    );
  }, [recentCrs, dateRange]);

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

  if (loading && nodesPlanned === 0 && recentCrs.length === 0) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-slate-500 text-sm">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
        Loading Rollout Executive Dashboard...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Filter Bar: Site Selector, Date Range & Refresh */}
      <div className="app-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            CR &amp; SMI Rollout Executive Dashboard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live node upgrade progress, execution mode success rates, and active
            blockers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedSite}
            onChange={(e) => dispatch(setDashboardSiteFilter(e.target.value))}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white"
          >
            <option value="ALL">Site: All Sites ({sites.length})</option>
            {sites.map((s) => (
              <option key={s.id} value={s.siteCode}>
                {s.siteCode}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => dispatch(setDashboardDateRange(e.target.value))}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white"
          >
            <option value="ALL">Window: All Dates</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
          </select>

          <button
            type="button"
            onClick={() => dispatch(fetchDashboardData(selectedSite))}
            className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* 2. KPI Summary Cards (4-Column Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active CRs */}
        <div
          onClick={() => navigate("/crs")}
          className="app-card p-5 cursor-pointer hover:border-blue-300 transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>ACTIVE CRs</span>
              <Activity className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {activeCrs}
              </span>
            </div>
            <p className="text-xs text-slate-400 py-1">
              Planned &amp; In-Progress changes
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="text-xs text-blue-600 font-medium inline-flex items-center gap-0.5 shrink-0">
              <span>CR Registry</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Card 2: Nodes Planned */}
        <div
          onClick={() => navigate("/planner")}
          className="app-card p-5 cursor-pointer hover:border-blue-300 transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>NODES PLANNED</span>
              <Server className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {nodesPlanned}
              </span>
            </div>
            <p className="text-xs text-slate-400 py-1">
              {selectedSite === "ALL"
                ? "Across all target sites"
                : `Filtered to ${selectedSite}`}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-0.5 shrink-0">
              <span>{statusSplit["Upgraded"] || 0} Upgraded</span>
            </div>
          </div>
        </div>

        {/* Card 3: Open SRs */}
        <div
          onClick={() => navigate("/srs")}
          className="app-card p-5 cursor-pointer hover:border-red-300 transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>OPEN SRs</span>
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span
                className={`text-2xl font-bold ${
                  openSrs > 0 ? "text-red-600" : "text-slate-900"
                }`}
              >
                {openSrs}
              </span>
            </div>
            <p className="text-xs text-slate-400 py-1">
              Open &amp; Investigating incidents
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="text-xs text-red-600 font-medium inline-flex items-center gap-0.5 shrink-0">
              <span>SR Tracking</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Card 4: Overall Rollout Success Rate */}
        {/* Card 4: Overall Rollout Success Rate (with Manual & Single-Click split) */}
        <div className="app-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>OVERALL SUCCESS RATE</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600">
              {overallRate}%
            </span>
          </div>
          <div className="mt-2.5 w-full bg-slate-200 rounded-full h-1.5">
            <div
              className="bg-emerald-500 h-1.5 rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, overallRate))}%` }}
            />
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-medium">
            <span className="inline-flex items-center gap-1 text-slate-600">
              <Wrench className="w-3 h-3 text-slate-500" />
              Manual:{" "}
              <strong className="font-mono text-slate-800">
                {manualRate}%
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 text-blue-700">
              <Zap className="w-3 h-3 text-blue-600" />
              Single-Click:{" "}
              <strong className="font-mono text-blue-800">
                {singleClickRate}%
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* 4. Visual Charts (2-Column Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Chart: Donut / Ring Progress Breakdown */}
        <div className="app-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Rollout Stage Status Breakdown
            </h3>
            <p className="text-xs text-slate-500">
              Distribution across Upgraded, Pre-check Passed, Planned, and
              Failed nodes
            </p>
          </div>

          <div className="py-6 flex flex-col sm:flex-row items-center justify-center gap-8">
            <div
              className="relative w-40 h-40 rounded-full flex items-center justify-center shrink-0"
              style={{ background: statusSegments.conicGradient }}
            >
              <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                <span className="text-xl font-bold text-slate-900">
                  {statusSegments.total}
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  Total Nodes
                </span>
              </div>
            </div>

            <div className="space-y-2.5 w-full max-w-xs">
              {statusSegments.items.map((seg) => {
                const pct =
                  statusSegments.total > 0
                    ? Math.round((seg.count / statusSegments.total) * 100)
                    : 0;
                return (
                  <div
                    key={seg.label}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${seg.badgeClass}`}
                      />
                      {seg.label}
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {seg.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Chart: Stacked Bar Breakdown by Node Type */}
        <div className="app-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Breakdown by Node Type
              </h3>
              <p className="text-xs text-slate-500">
                Passed, Pending, and Failed counts per hardware/VNF role
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Passed
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-slate-300" /> Pending
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500" /> Failed
              </span>
            </div>
          </div>

          {breakdown.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No node type statistics available for the selected scope.
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {breakdown.map((row) => {
                const total = row.passed + row.failed + row.pending;
                const passPct = total > 0 ? (row.passed / total) * 100 : 0;
                const pendPct = total > 0 ? (row.pending / total) * 100 : 0;
                const failPct = total > 0 ? (row.failed / total) * 100 : 0;

                return (
                  <div key={row.nodeType} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-mono font-bold text-slate-800">
                        {row.nodeType}
                      </span>
                      <span className="font-mono text-slate-500">
                        {row.passed} pass / {row.pending} pend / {row.failed}{" "}
                        fail
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                      {passPct > 0 && (
                        <div
                          className="bg-emerald-500 h-full"
                          style={{ width: `${passPct}%` }}
                        />
                      )}
                      {pendPct > 0 && (
                        <div
                          className="bg-slate-300 h-full"
                          style={{ width: `${pendPct}%` }}
                        />
                      )}
                      {failPct > 0 && (
                        <div
                          className="bg-red-500 h-full"
                          style={{ width: `${failPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 5. Recent Change Requests Table */}
      <div className="app-card overflow-hidden">
        <div className="app-card-header">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Recent Change Requests ({displayedRecentCrs.length})
            </h3>
            <p className="text-xs text-slate-500">
              Click any CR row to inspect target nodes and update rollout stages
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/crs")}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            View All CRs →
          </button>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>CR ID</th>
                <th>Title</th>
                <th>Scheduled Date</th>
                <th>Nodes (Done / Total)</th>
                <th>Open SRs</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {displayedRecentCrs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-8 text-xs text-slate-400"
                  >
                    No recent Change Requests found.
                  </td>
                </tr>
              ) : (
                displayedRecentCrs.map((cr) => {
                  const total = cr.totalNodes ?? 0;
                  const done = cr.completedNodes ?? 0;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                  return (
                    <tr
                      key={cr.id ?? cr.crNumber}
                      onClick={() =>
                        navigate("/crs", {
                          state: {
                            action: "UPDATE_CR",
                            crId: cr.id,
                            crNumber: cr.crNumber,
                          },
                        })
                      }
                      className="cursor-pointer hover:bg-blue-50/40"
                    >
                      <td className="font-mono font-bold text-blue-600">
                        {cr.crNumber}
                      </td>
                      <td className="font-semibold text-slate-900">
                        {cr.title}
                      </td>
                      <td className="font-mono text-xs text-slate-600">
                        {cr.scheduledDate || "—"}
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
                            {done}/{total}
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
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
