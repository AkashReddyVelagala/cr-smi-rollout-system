import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { X, AlertTriangle } from "lucide-react";
import { createServiceRequest } from "../../store/slices/srSlice";

export default function RaiseSrModal({
  isOpen,
  initialContext = null,
  onClose,
}) {
  const dispatch = useDispatch();
  const { crs, executions } = useSelector((state) => state.srs);

  const [crId, setCrId] = useState(initialContext?.crId || "");
  const [nodeId, setNodeId] = useState(initialContext?.nodeId || "");
  const [severity, setSeverity] = useState("S2");
  const [assignedEngineer, setAssignedEngineer] = useState("Operations NetOps");
  const [summary, setSummary] = useState(initialContext?.defaultSummary || "");

  if (!isOpen) return null;

  const availableNodes = crId
    ? executions.filter((e) => String(e.crId) === String(crId))
    : executions.filter((e) => e.crStatus === "FAILED");

  const clearForm = () => {
    setCrId("");
    setNodeId("");
    setSeverity("S2");
    setAssignedEngineer("Operations NetOps");
    setSummary("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!crId || !summary.trim()) return;

    try {
      await dispatch(
        createServiceRequest({
          crId,
          nodeId: nodeId || undefined,
          severity,
          summary: summary.trim(),
          assignedEngineer: assignedEngineer.trim() || "Operations NetOps",
        }),
      ).unwrap();
      clearForm();
      onClose();
    } catch {
      // Error banner is handled by srSlice
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-red-50/60">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <h3 className="text-base font-bold text-slate-900">
              Raise Service Request (SR)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5 cursor-pointer" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Linked Change Request (CR)
              </label>
              <select
                required
                value={crId}
                onChange={(e) => {
                  setCrId(e.target.value);
                  setNodeId("");
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {crs.map((raw) => {
                  const c = raw.summary ?? raw;
                  if (c.status === "FAILED")
                    return (
                      <option key={c.id} value={c.id}>
                        {c.crNumber} - {c.targetSites?.join(", ")}
                      </option>
                    );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Impacted Node
              </label>
              <select
                value={nodeId}
                onChange={(e) => setNodeId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {availableNodes.map((n) => (
                  <option key={n.executionId ?? n.id} value={n.nodeId}>
                    {n.nodeName} ({n.siteName} / {n.rackName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Severity Level
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="S1">S1 — Critical (Service Impacting)</option>
                <option value="S2">S2 — High</option>
                <option value="S3">S3 — Medium </option>
                <option value="S4">S4 — Low (Minor)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Engineer
              </label>
              <input
                type="text"
                required
                value={assignedEngineer}
                onChange={(e) => setAssignedEngineer(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Failure Summary
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g., Pre-check BGP neighbor session down on spine-01"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              Create Service Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
