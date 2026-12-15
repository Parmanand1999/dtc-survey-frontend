import { useState } from "react";
import { toast } from "react-toastify";
import { getErrorMessage } from "@/utils/apiError";

const linkButton = "cursor-pointer text-xs font-semibold text-primary hover:underline disabled:cursor-wait disabled:opacity-60";

// Shows the masked number. An admin (requirements:view_pii) also gets a "Reveal number" button. It asks for a
// reason first; the server saves the reason in the audit log (who, when, which record, why) and only then
// sends the full number (RFP 7.14).
// `onReveal(reason)` calls the right API and returns the full number, so Requirements and Issues share this.
// The number is kept in this component only, so leaving the page or pressing Hide removes it.
const RevealPhone = ({ onReveal, maskedPhone, canReveal }) => {
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState(null);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");

  const tooShort = reason.trim().length < 5;

  const reveal = async (event) => {
    event.preventDefault();
    if (tooShort) return;
    setBusy(true);
    try {
      setPhone(await onReveal(reason.trim()));
      setAsking(false);
      setReason("");
    } catch (err) {
      // e.g. too many reveals in a short time, or the audit entry could not be saved
      toast.error(err.response ? getErrorMessage(err, "Could not reveal the number.") : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <span className="font-medium">{phone ?? maskedPhone}</span>
      {canReveal &&
        (phone ? (
          <button type="button" className={linkButton} onClick={() => setPhone(null)}>
            Hide
          </button>
        ) : asking ? (
          <form onSubmit={reveal} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={200}
              autoFocus
              placeholder="Reason for revealing (logged)"
              aria-label="Reason for revealing (logged)"
              className="w-64 rounded border border-gray-300 px-2 py-1 text-xs font-normal"
            />
            <button type="submit" className={linkButton} disabled={busy || tooShort}>
              {busy ? "Revealing…" : "Reveal number"}
            </button>
            <button type="button" className={linkButton} disabled={busy} onClick={() => { setAsking(false); setReason(""); }}>
              Cancel
            </button>
          </form>
        ) : (
          <button type="button" className={linkButton} onClick={() => setAsking(true)}>
            Reveal number
          </button>
        ))}
    </span>
  );
};

export default RevealPhone;
