import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  FileText,
  Loader2,
  PlusCircle,
} from "lucide-react";
import {
  updateCrStatus,
  updateNodeStageFromCr,
  appendCrAuditLog,
  raiseSrFromCr,
} from "../../store/slices/crSlice";

export default function CrDetailModal({
  crSummary,
  nodes = [],
  initialExecutionId = null,
  onClose,
}) {
  const dispatch = useDispatch();
  const {
    activeCrDetail,
    loadingDetail,
    executions: allExecutions,
  } = useSelector((state) => state.crs);

  // Unwrap nested .summary object returned by GET /api/v1/crs/{id}
  const detailSource = activeCrDetail?.summary ?? activeCrDetail ?? {};
  const fallbackSource = crSummary?.summary ?? crSummary ?? {};
  const cr = { ...fallbackSource, ...detailSource };

  const crId = cr.id ?? cr.crId ?? null;
  const crNumber = cr.crNumber ?? "";

  // 1. Keep ALL hooks at the top BEFORE any conditional returns
  const detailNodes = activeCrDetail?.nodes || activeCrDetail?.executions;
  const modalNodes =
    Array.isArray(detailNodes) && detailNodes.length > 0
      ? detailNodes
      : Array.isArray(nodes) && nodes.length > 0
        ? nodes
        : allExecutions.filter(
            (e) =>
              (crId && String(e.crId) === String(crId)) ||
              (crNumber && e.crNumber === crNumber),
          );

  const [crStatus, setCrStatus] = useState(cr.status || "PLANNED");
  const allNodesCompleted =
    modalNodes.length > 0 &&
    modalNodes.every(
      (n) =>
        n.preCheckStatus === "PASS" &&
        n.upgradeStatus === "PASS" &&
        n.postCheckStatus === "PASS",
    );
  const [executionMode, setExecutionMode] = useState(
    cr.executionMode || "SINGLE_CLICK",
  );
  const [crReason, setCrReason] = useState("");

  const [selectedExecutionId, setSelectedExecutionId] = useState("");
  const [stage, setStage] = useState("PRE_CHECK");
  const [stageStatus, setStageStatus] = useState("PASS");
  const [overrideGuard, setOverrideGuard] = useState(false);
  const [stageReason, setStageReason] = useState("");

  const [noteText, setNoteText] = useState("");

  const [showSrForm, setShowSrForm] = useState(false);
  const [srNodeId, setSrNodeId] = useState("");
  const [severity, setSeverity] = useState("S2");
  const [srSummary, setSrSummary] = useState("");

  // 2. Conditional returns come AFTER all hooks
  if (!crSummary && !activeCrDetail) return null;

  if (loadingDetail && !activeCrDetail) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-xl px-8 py-10 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-medium text-slate-600">
            Loading CR details...
          </p>
        </div>
      </div>
    );
  }

  const auditLogs = activeCrDetail?.auditLogs || activeCrDetail?.history || [];
  const activeExecutionId =
    selectedExecutionId ||
    initialExecutionId ||
    modalNodes[0]?.executionId ||
    modalNodes[0]?.id ||
    "";
  const activeSrNodeId = srNodeId || modalNodes[0]?.nodeId || "";

  const handleSaveCrStatus = async (e) => {
    if (e) e.preventDefault();
    if (!crId) return;
    try {
      await dispatch(
        updateCrStatus({
          crId,
          status: crStatus,
          executionMode,
          reason:
            crReason.trim() ||
            `Updated CR status to ${crStatus} (${executionMode})`,
        }),
      ).unwrap();
    } catch {
      // Error toast is handled by crSlice
    }
  };

  const handleAddAuditNote = async (e) => {
    e.preventDefault();
    if (!crId || !noteText.trim()) return;
    try {
      await dispatch(
        appendCrAuditLog({
          crId,
          reason: noteText.trim(),
        }),
      ).unwrap();
    } catch {
      // Error toast is handled by crSlice
    }
  };

  const handleRaiseSr = async (e) => {
    e.preventDefault();
    if (!crId || !srSummary.trim()) return;
    try {
      await dispatch(
        raiseSrFromCr({
          crId,
          nodeId: activeSrNodeId || undefined,
          severity,
          summary: srSummary.trim(),
          assignedEngineer: cr.ownerName || "Operations NetOps",
        }),
      ).unwrap();
    } catch {
      // Error toast is handled by crSlice
    }
  };

  const renderStageBadge = (val) => {
    const s = (val || "PENDING").toUpperCase();
    if (s === "PASS") return <span className="badge badge-success">Pass</span>;
    if (s === "FAIL") return <span className="badge badge-danger">Fail</span>;
    if (s === "IN_PROGRESS")
      return <span className="badge badge-info">In Progress</span>;
    if (s === "BLOCKED")
      return <span className="badge badge-warning">Blocked</span>;
    return <span className="badge badge-neutral">Pending</span>;
  };

  const currentSavedStatus = (cr.status || "PLANNED").toUpperCase();

  const ALLOWED_NEXT_STATUSES = {
    PLANNED: ["SCHEDULED"],
    SCHEDULED: ["IN_PROGRESS", "DEFERRED"],
    IN_PROGRESS: ["COMPLETED", "FAILED"],
    DEFERRED: ["SCHEDULED", "IN_PROGRESS"],
    COMPLETED: [],
    FAILED: ["IN_PROGRESS"],
  };

  const allowedNext = ALLOWED_NEXT_STATUSES[currentSavedStatus] || [];
  const isOptionAllowed = (value) =>
    value === currentSavedStatus || allowedNext.includes(value);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-slate-900">
                {cr.crNumber} — {cr.title}
              </h3>
              <span className="badge badge-info">{cr?.status}</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Owner:{" "}
              <span className="font-semibold text-slate-700">
                {cr.ownerName || "—"}
              </span>
              {" • "}Scheduled Date:{" "}
              <span className="font-mono">{cr.scheduledDate || "—"}</span>
              {cr.executionMode ? ` • Mode: ${cr.executionMode}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}

        <div className="p-6 overflow-y-auto space-y-6">
          {/* 1. Update Overall CR Status */}
          <form
            onSubmit={handleSaveCrStatus}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                Update Overall CR Status
              </span>
              <button
                type="button"
                onClick={() => setShowSrForm((prev) => !prev)}
                className="text-xs font-semibold text-red-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <AlertCircle className="w-3.5 h-3.5 " />
                {showSrForm ? "Cancel SR" : "Raise SR"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  CR Status
                </label>
                <select
                  value={crStatus}
                  onChange={(e) => setCrStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {isOptionAllowed("PLANNED") && (
                    <option value="PLANNED">Planned</option>
                  )}
                  {isOptionAllowed("SCHEDULED") && (
                    <option value="SCHEDULED">Scheduled</option>
                  )}
                  {isOptionAllowed("IN_PROGRESS") && (
                    <option value="IN_PROGRESS">In Progress</option>
                  )}
                  {isOptionAllowed("DEFERRED") && (
                    <option value="DEFERRED">Deferred</option>
                  )}
                  {isOptionAllowed("COMPLETED") && (
                    <option value="COMPLETED" disabled={!allNodesCompleted}>
                      Completed
                    </option>
                  )}
                  {isOptionAllowed("FAILED") && (
                    <option value="FAILED">Failed</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Execution Mode
                </label>
                <select
                  value={executionMode}
                  onChange={(e) => setExecutionMode(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="MANUAL">Manual</option>
                  <option value="SINGLE_CLICK">Single-Click</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Change Reason
                </label>
                <input
                  type="text"
                  placeholder="Enter reason for CR update..."
                  value={crReason}
                  onChange={(e) => setCrReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="btn-primary w-full justify-center text-xs py-2.5"
                >
                  Update Status
                </button>
              </div>
            </div>
          </form>

          {/* Optional Inline Raise SR Panel */}
          {showSrForm && (
            <form
              onSubmit={handleRaiseSr}
              className="p-4 rounded-xl border border-red-200 bg-red-50/40 space-y-3"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-red-700">
                Escalate &amp; Raise Service Request (SR)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Severity
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="S1">S1 - Critical</option>
                    <option value="S2">S2 - High</option>
                    <option value="S3">S3 - Medium</option>
                    <option value="S4">S4 - Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Impacted Node
                  </label>
                  <select
                    value={activeSrNodeId}
                    onChange={(e) => setSrNodeId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">CR-Level / Multiple</option>
                    {nodes.map((n) => (
                      <option key={n.nodeId || n.id} value={n.nodeId}>
                        {n.nodeName} ({n.rackName})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Issue Summary
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Describe failure reason or blocking condition..."
                    value={srSummary}
                    onChange={(e) => setSrSummary(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                >
                  Create &amp; Link SR
                </button>
              </div>
            </form>
          )}

          {/* 2. Target Nodes & Stage Execution Table + Stage Update Controls */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              Target Nodes &amp; Rollout Stages ({nodes.length})
            </h4>

            {nodes.length > 0 &&
              modalNodes.length > 0 &&
              (() => {
                const normalizedCrStatus = (
                  cr.status || "PLANNED"
                ).toUpperCase();
                const isPreCheckOnly =
                  normalizedCrStatus === "PLANNED" ||
                  normalizedCrStatus === "SCHEDULED";
                const isInProgress = normalizedCrStatus === "IN_PROGRESS";
                const isCompleted = normalizedCrStatus === "COMPLETED";
                const isStageUpdateLocked = !isPreCheckOnly && !isInProgress;
                const effectiveStage = isPreCheckOnly ? "PRE_CHECK" : stage;

                return (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!activeExecutionId || isStageUpdateLocked) return;
                      try {
                        await dispatch(
                          updateNodeStageFromCr({
                            crId,
                            executionId: activeExecutionId,
                            stage: effectiveStage,
                            status: stageStatus,
                            overrideGuard,
                            reason:
                              stageReason.trim() ||
                              `Updated ${effectiveStage} to ${stageStatus}`,
                          }),
                        ).unwrap();
                        setStageReason("");
                      } catch {
                        // Error toast is displayed by crSlice
                      }
                    }}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-3"
                  >
                    {/* Contextual Rule Banner */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        Node Stage Execution
                      </span>
                      {isPreCheckOnly && (
                        <span className="text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full font-medium">
                          CR is {normalizedCrStatus}: Only Pre-Check updates
                          allowed
                        </span>
                      )}
                      {isInProgress && (
                        <span className="text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full font-medium">
                          CR In Progress: Pre-Check, Upgrade &amp; Post-Check
                          enabled
                        </span>
                      )}
                      {isCompleted && (
                        <span className="text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full font-medium">
                          CR Completed: Stage updates disabled, only audit log
                          enabled
                        </span>
                      )}
                      {isStageUpdateLocked && !isCompleted && (
                        <span className="text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full font-medium">
                          CR is {normalizedCrStatus}: Change CR status to In
                          Progress to update stages
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Node
                        </label>
                        <select
                          disabled={isStageUpdateLocked}
                          value={activeExecutionId}
                          onChange={(e) =>
                            setSelectedExecutionId(e.target.value)
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono bg-white disabled:bg-slate-100"
                        >
                          {modalNodes.map((n) => (
                            <option
                              key={n.executionId ?? n.id}
                              value={n.executionId ?? n.id}
                            >
                              {n.nodeName} ({n.rackName})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Stage
                        </label>
                        <select
                          disabled={isStageUpdateLocked}
                          value={effectiveStage}
                          onChange={(e) => setStage(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                        >
                          <option value="PRE_CHECK">Pre-Check</option>
                          <option value="UPGRADE" disabled={isPreCheckOnly}>
                            Upgrade{" "}
                            {isPreCheckOnly ? "(Requires In Progress)" : ""}
                          </option>
                          <option value="POST_CHECK" disabled={isPreCheckOnly}>
                            Post-Check{" "}
                            {isPreCheckOnly ? "(Requires In Progress)" : ""}
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Result
                        </label>
                        <select
                          disabled={isStageUpdateLocked}
                          value={stageStatus}
                          onChange={(e) => setStageStatus(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="PASS">Pass</option>
                          <option value="FAIL">Fail</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Reason
                        </label>
                        <input
                          type="text"
                          disabled={isStageUpdateLocked}
                          placeholder="Stage note..."
                          value={stageReason}
                          onChange={(e) => setStageReason(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs disabled:bg-slate-100"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isStageUpdateLocked || isPreCheckOnly}
                          checked={overrideGuard}
                          onChange={(e) => setOverrideGuard(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Override sequence guard
                      </label>
                      <button
                        type="submit"
                        disabled={isStageUpdateLocked}
                        className="btn-secondary text-xs py-1.5 px-3 disabled:opacity-50"
                      >
                        Save Node Stage
                      </button>
                    </div>
                  </form>
                );
              })()}

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Site / Rack</th>
                    <th>Node</th>
                    <th>Type</th>
                    <th>From → To</th>
                    <th>Pre-Check</th>
                    <th>Upgrade</th>
                    <th>Post-Check</th>
                  </tr>
                </thead>
                <tbody>
                  {nodes.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="text-center py-6 text-xs text-slate-400"
                      >
                        No node executions linked to this CR.
                      </td>
                    </tr>
                  ) : (
                    nodes.map((n) => (
                      <tr key={n.executionId ?? n.id}>
                        <td className="text-xs">
                          <span className="font-semibold">{n.siteName}</span>{" "}
                          <span className="text-slate-400">/ {n.rackName}</span>
                        </td>
                        <td className="font-mono text-xs font-bold">
                          {n.nodeName}
                        </td>
                        <td>
                          <span className="badge badge-neutral">
                            {n.nodeType}
                          </span>
                        </td>
                        <td className="font-mono text-xs text-slate-600">
                          {n.fromVersion ?? n.currentVersion} →{" "}
                          <span className="text-blue-700 font-semibold">
                            {n.toVersion ?? n.updatedVersion}
                          </span>
                        </td>
                        <td>{renderStageBadge(n.preCheckStatus)}</td>
                        <td>{renderStageBadge(n.upgradeStatus)}</td>
                        <td>{renderStageBadge(n.postCheckStatus)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Add Standalone Audit Log & View Timeline */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-600" />
              Audit Log
            </h4>

            <form onSubmit={handleAddAuditNote} className="flex gap-2">
              <input
                type="text"
                placeholder="Add operational log entry or engineer note with reason..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
              <button
                type="submit"
                disabled={!noteText.trim()}
                className="btn-secondary text-xs inline-flex items-center gap-1"
              >
                <PlusCircle className="w-3.5 h-3.5" /> Add Log
              </button>
            </form>

            {loadingDetail ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                Loading audit history...
              </div>
            ) : auditLogs.length === 0 ? (
              <p className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500">
                No audit log entries recorded yet.
              </p>
            ) : (
              <div className="space-y-2 border-l-2 border-blue-200 pl-4 ml-1 max-h-52 overflow-y-auto">
                {auditLogs.map((log, i) => (
                  <div
                    key={log.id || i}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{log.action}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString()
                          : ""}
                      </span>
                    </div>
                    {(log.previousState || log.newState) && (
                      <div className="font-mono text-[11px] text-slate-600 mt-1">
                        {log.previousState || "INIT"} → {log.newState}
                      </div>
                    )}
                    {log.reason && (
                      <p className="text-slate-600 mt-1">{log.reason}</p>
                    )}
                    {log.performedBy && (
                      <p className="text-[11px] text-slate-400 mt-1">
                        By: {log.performedBy}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
