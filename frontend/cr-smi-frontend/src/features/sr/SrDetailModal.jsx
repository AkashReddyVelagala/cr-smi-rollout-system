import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { X, Clock, ShieldAlert, Loader2 } from "lucide-react";
import { updateServiceRequest } from "../../store/slices/srSlice";

export default function SrDetailModal({ srSummary, onClose }) {
  const dispatch = useDispatch();
  const { activeSrDetail, loadingDetail } = useSelector((state) => state.srs);

  const detail = activeSrDetail?.summary ?? activeSrDetail ?? {};
  const sr = { ...srSummary, ...detail };
  const srId = sr.id ?? sr.srId;

  const [statusOverride, setStatusOverride] = useState(null);
  const [engineerOverride, setEngineerOverride] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState("");

  if (!srSummary && !activeSrDetail) return null;

  if (loadingDetail && !activeSrDetail) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-xl px-8 py-10 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-medium text-slate-600">
            Loading SR details...
          </p>
        </div>
      </div>
    );
  }

  const currentStatus = statusOverride ?? sr.status ?? "OPEN";
  const currentEngineer = engineerOverride ?? sr.assignedEngineer ?? "";
  const timeline = activeSrDetail?.auditLogs || activeSrDetail?.history || [];

  const handleSave = async (e) => {
    e.preventDefault();
    if (!srId) return;

    try {
      await dispatch(
        updateServiceRequest({
          srId,
          status: currentStatus,
          assignedEngineer: currentEngineer.trim() || undefined,
          resolutionNotes:
            resolutionNotes.trim() || `Updated SR status to ${currentStatus}`,
        }),
      ).unwrap();
      onClose();
    } catch {
      // Error toast is displayed by srSlice
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-red-600" />
              <h3 className="text-base font-bold text-slate-900">
                {sr.srNumber} — {sr.summary}
              </h3>
              <span className="badge badge-danger">{sr.severity}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Linked CR:{" "}
              <span className="font-mono font-semibold text-blue-600">
                {sr.crNumber || "—"}
              </span>
              {" • "}Location:{" "}
              <span className="font-semibold text-slate-700">
                {sr.siteName || "—"} / {sr.rackName || "—"} /{" "}
                {sr.nodeName || "CR-Level"}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5 cursor-pointer" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Incident Status
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setStatusOverride(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="OPEN">Open</option>
                <option value="INVESTIGATING">Investigating</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Engineer
              </label>
              <input
                type="text"
                value={currentEngineer}
                onChange={(e) => setEngineerOverride(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Resolution / Activity Comment
            </label>
            <textarea
              rows={3}
              placeholder="Add resolution steps or status update reason..."
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          {/* Audit Trail Timeline */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-600" />
              Incident Audit Trail
            </h4>
            {timeline.length === 0 ? (
              <p className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500">
                No incident history entries recorded yet.
              </p>
            ) : (
              <div className="space-y-2 border-l-2 border-blue-200 pl-4 ml-1 max-h-44 overflow-y-auto">
                {timeline.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs"
                  >
                    <div className="flex justify-between font-semibold text-slate-800">
                      <span>{item.action}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleString()
                          : ""}
                      </span>
                    </div>
                    {item.reason && (
                      <p className="text-slate-600 mt-1">{item.reason}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
