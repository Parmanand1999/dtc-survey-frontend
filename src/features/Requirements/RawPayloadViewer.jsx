import { useState } from "react";
import { toast } from "react-toastify";
import { getRawPayloadApi } from "@/Services/requirementService";
import { getErrorMessage } from "@/utils/apiError";

const linkButton = "cursor-pointer text-xs font-semibold text-primary hover:underline disabled:cursor-wait disabled:opacity-60";

// Admin only. Shows exactly what RannCX sent for this requirement (RFP 6.1), phone numbers masked.
// A reason is asked first and saved in the audit log together with who looked and which version.
const RawPayloadViewer = ({ requirementId, version }) => {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [payload, setPayload] = useState(null);

  const tooShort = reason.trim().length < 5;

  const view = async (event) => {
    event.preventDefault();
    if (tooShort) return;
    setBusy(true);
    try {
      const { data } = await getRawPayloadApi(requirementId, reason.trim(), version);
      setPayload(data.data.payload);
      setAsking(false);
      setReason("");
    } catch (err) {
      toast.error(err.response ? getErrorMessage(err, "Could not load the original request.") : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  };

  if (payload) {
    return (
      <div className="flex flex-col gap-2">
        <pre className="max-h-80 overflow-auto rounded border border-gray-200 bg-gray-50 p-3 text-xs">{JSON.stringify(payload, null, 2)}</pre>
        <button type="button" className={`${linkButton} self-start`} onClick={() => setPayload(null)}>
          Hide
        </button>
      </div>
    );
  }

  if (asking) {
    return (
      <form onSubmit={view} className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={200}
          autoFocus
          placeholder="Reason for viewing (logged)"
          aria-label="Reason for viewing (logged)"
          className="w-72 rounded border border-gray-300 px-2 py-1 text-xs"
        />
        <button type="submit" className={linkButton} disabled={busy || tooShort}>
          {busy ? "Loading…" : "View"}
        </button>
        <button type="button" className={linkButton} disabled={busy} onClick={() => { setAsking(false); setReason(""); }}>
          Cancel
        </button>
      </form>
    );
  }

  return (
    <button type="button" className={linkButton} onClick={() => setAsking(true)}>
      View (admin only, logged)
    </button>
  );
};

export default RawPayloadViewer;
